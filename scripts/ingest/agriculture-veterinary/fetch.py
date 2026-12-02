"""Ingest script for Agriculture & Veterinary institutions across all 36 Indian states/UTs."""
from __future__ import annotations

import csv
import datetime as dt
import html
import json
import re
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT))

from scripts.ingest.shared import (  # noqa: E402
    CANONICAL_STATES,
    ThrottledHttpClient,
    canonicalize_state,
    generate_id,
    normalize_name,
    normalize_record,
    validate_staged_file,
)

CATEGORY = "agriculture-veterinary"
RAW_DIR = ROOT / "data-staging" / CATEGORY / "raw"
NORM_DIR = ROOT / "data-staging" / CATEGORY / "normalized"
MANUAL_DIR = ROOT / "data-staging" / "manual-drop" / CATEGORY
CHECKPOINT_FILE = RAW_DIR / "checkpoint.json"

ICAR_URL = "https://icar.org.in/agricultural-universities"
WIKI_API = "https://en.wikipedia.org/w/api.php"
OPENALEX_API = "https://api.openalex.org/institutions"

STATE_NAMES_SORTED = sorted(
    set(list(CANONICAL_STATES.values()) + ["Delhi", "Jammu & Kashmir", "Orissa", "Pondicherry", "Uttaranchal"]),
    key=len,
    reverse=True,
)


def load_checkpoint() -> Dict[str, Any]:
    if CHECKPOINT_FILE.exists():
        return json.loads(CHECKPOINT_FILE.read_text(encoding="utf-8"))
    return {"completed_sources": []}


def save_checkpoint(cp: Dict[str, Any]) -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    CHECKPOINT_FILE.write_text(json.dumps(cp, indent=2), encoding="utf-8")


def infer_state_from_text(text: str) -> Optional[str]:
    if not text:
        return None
    for candidate in STATE_NAMES_SORTED:
        if re.search(rf"\b{re.escape(candidate)}\b", text, re.IGNORECASE):
            res = canonicalize_state(candidate)
            if res:
                return res[0]
    return None


def fetch_icar(client: ThrottledHttpClient) -> List[Dict[str, Any]]:
    raw_file = RAW_DIR / "icar_universities.html"
    if not raw_file.exists():
        raw_bytes = client.get(ICAR_URL)
        body = raw_bytes.decode("utf-8", errors="replace") if raw_bytes else ""
        if body:
            raw_file.write_text(body, encoding="utf-8")
    else:
        body = raw_file.read_text(encoding="utf-8")

    records: List[Dict[str, Any]] = []
    # Parse table rows or list items with links
    rows = re.findall(r"<tr[^>]*>(.*?)</tr>", body, re.DOTALL | re.IGNORECASE)
    for row in rows:
        cells = re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", row, re.DOTALL | re.IGNORECASE)
        if not cells:
            continue
        text_cells = [html.unescape(re.sub(r"<[^>]+>", " ", c)).strip() for c in cells]
        text_cells = [re.sub(r"\s+", " ", c) for c in text_cells if c]
        if not text_cells:
            continue
        # Skip header rows
        joined = " ".join(text_cells).lower()
        if "university" not in joined and "institute" not in joined and "college" not in joined:
            continue
        if text_cells[0].lower() in ("s.no", "sl.no", "sr.no", "name", "university"):
            continue
        # Find link if any
        m_href = re.search(r'href=["\'](https?://[^"\']+)["\']', row, re.IGNORECASE)
        website = m_href.group(1) if m_href else None
        # Pick longest cell with university/institute/college as name
        name = max(text_cells, key=len)
        if len(text_cells) >= 2 and re.match(r"^\d+\.?$", text_cells[0]):
            name = text_cells[1]
        state_slug = infer_state_from_text(" ".join(text_cells))
        if not state_slug:
            continue
        records.append({
            "name": name,
            "stateSlug": state_slug,
            "website": website,
            "type": "Government",
            "source": "ICAR",
            "sourceUrl": ICAR_URL,
        })
    return records


def fetch_wikipedia_category(client: ThrottledHttpClient, cat_title: str, out_name: str) -> List[Dict[str, Any]]:
    raw_file = RAW_DIR / f"{out_name}.json"
    if raw_file.exists():
        pages = json.loads(raw_file.read_text(encoding="utf-8"))
    else:
        pages = []
        cmcontinue = None
        while True:
            params = (
                f"?action=query&list=categorymembers&cmtitle={cat_title}"
                f"&cmtype=page&cmlimit=100&format=json"
            )
            if cmcontinue:
                params += f"&cmcontinue={cmcontinue}"
            raw_bytes = client.get(WIKI_API + params)
            if not raw_bytes:
                break
            data = json.loads(raw_bytes.decode("utf-8", errors="replace"))
            members = data.get("query", {}).get("categorymembers", [])
            pages.extend(members)
            cmcontinue = data.get("continue", {}).get("cmcontinue")
            if not cmcontinue:
                break
        raw_file.write_text(json.dumps(pages, indent=2), encoding="utf-8")

    records: List[Dict[str, Any]] = []
    for p in pages:
        title = p.get("title", "")
        if not title or title.startswith("List of ") or title.startswith("Category:"):
            continue
        state_slug = infer_state_from_text(title)
        if not state_slug:
            continue
        records.append({
            "name": title,
            "stateSlug": state_slug,
            "source": "Wikipedia",
            "sourceUrl": f"https://en.wikipedia.org/wiki/{title.replace(' ', '_')}",
        })
    return records


def fetch_openalex(client: ThrottledHttpClient) -> List[Dict[str, Any]]:
    raw_file = RAW_DIR / "openalex_agri_vet.json"
    if raw_file.exists():
        results = json.loads(raw_file.read_text(encoding="utf-8"))
    else:
        results = []
        seen_oa = set()
        for kw in ("agriculture", "veterinary", "horticulture", "fisheries", "forestry", "dairy"):
            url = f"{OPENALEX_API}?filter=country_code:IN,type:education&search={kw}&per-page=100"
            raw_bytes = client.get(url)
            if not raw_bytes:
                continue
            data = json.loads(raw_bytes.decode("utf-8", errors="replace"))
            for item in data.get("results", []):
                oid = item.get("id")
                if oid and oid not in seen_oa:
                    seen_oa.add(oid)
                    results.append(item)
        raw_file.write_text(json.dumps(results, indent=2), encoding="utf-8")

    records: List[Dict[str, Any]] = []
    for item in results:
        name = item.get("display_name") or ""
        geo = item.get("geo") or {}
        region = geo.get("region") or ""
        city = geo.get("city") or ""
        res = canonicalize_state(region)
        state_slug = (res[0] if res else None) or infer_state_from_text(name)
        if not state_slug:
            continue
        records.append({
            "name": name,
            "stateSlug": state_slug,
            "city": city or None,
            "website": item.get("homepage_url"),
            "source": "OpenAlex",
            "sourceUrl": item.get("id") or OPENALEX_API,
        })
    return records


def load_manual_drop() -> List[Dict[str, Any]]:
    records: List[Dict[str, Any]] = []
    if not MANUAL_DIR.exists():
        return records
    for f in MANUAL_DIR.iterdir():
        if f.suffix.lower() == ".json":
            data = json.loads(f.read_text(encoding="utf-8"))
            items = data if isinstance(data, list) else data.get("items", [])
            for item in items:
                res = canonicalize_state(item.get("stateSlug") or item.get("state") or "")
                st = res[0] if res else None
                if st and item.get("name"):
                    item["stateSlug"] = st
                    item.setdefault("source", "ManualDrop")
                    item.setdefault("sourceUrl", "https://icar.org.in/agricultural-universities")
                    records.append(item)
        elif f.suffix.lower() == ".csv":
            with f.open("r", encoding="utf-8-sig") as fh:
                for row in csv.DictReader(fh):
                    res = canonicalize_state(row.get("stateSlug") or row.get("state") or "")
                    st = res[0] if res else None
                    if st and row.get("name"):
                        row["stateSlug"] = st
                        row.setdefault("source", "ManualDrop")
                        row.setdefault("sourceUrl", "https://icar.org.in/agricultural-universities")
                        records.append(row)
    return records


def main() -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    NORM_DIR.mkdir(parents=True, exist_ok=True)
    cp = load_checkpoint()
    client = ThrottledHttpClient(min_interval_sec=1.0)
    now_iso = dt.datetime.now(dt.timezone.utc).isoformat()

    all_raw: List[Dict[str, Any]] = []
    all_raw.extend(load_manual_drop())
    all_raw.extend(fetch_icar(client))
    all_raw.extend(fetch_wikipedia_category(client, "Category:Agricultural_universities_and_colleges_in_India", "wiki_agri"))
    all_raw.extend(fetch_wikipedia_category(client, "Category:Veterinary_schools_in_India", "wiki_vet"))
    all_raw.extend(fetch_openalex(client))

    cp["last_run"] = now_iso
    cp["raw_count"] = len(all_raw)
    save_checkpoint(cp)

    # Group by stateSlug and deduplicate by normalized name
    by_state: Dict[str, List[Dict[str, Any]]] = {slug: [] for slug in CANONICAL_STATES}
    seen_per_state: Dict[str, set] = {slug: set() for slug in CANONICAL_STATES}

    for raw in all_raw:
        slug = raw.get("stateSlug")
        if slug not in by_state:
            continue
        norm_n = normalize_name(raw.get("name", ""))
        if not norm_n:
            continue
        key = re.sub(r"[^a-z0-9]", "", norm_n.lower())
        if key in seen_per_state[slug]:
            continue
        seen_per_state[slug].add(key)
        seq = len(by_state[slug]) + 1
        rec = normalize_record(
            raw,
            category=CATEGORY,
            state_raw=CANONICAL_STATES[slug],
            seq=seq,
            source=raw.get("source") or "Unknown",
            source_url=raw.get("sourceUrl") or ICAR_URL,
            fetched_at=now_iso,
        )
        if rec:
            by_state[slug].append(rec)

    total_items = 0
    total_errors = 0
    for slug in sorted(CANONICAL_STATES):
        out_path = NORM_DIR / f"{slug}.json"
        out_path.write_text(json.dumps(by_state[slug], indent=2, ensure_ascii=False), encoding="utf-8")
        count, errs = validate_staged_file(out_path)
        total_items += count
        total_errors += len(errs)
        if errs:
            print(f"ERRORS in {slug}: {errs[:3]}")

    print(f"Done. Total normalized items: {total_items}, validation errors: {total_errors}")


if __name__ == "__main__":
    from official_extract import extract
    extract()
