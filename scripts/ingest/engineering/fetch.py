"""Ingest engineering institutions for all 36 Indian states/UTs."""
import csv
import datetime
import json
import os
import re
import sys
import urllib.parse
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))

from scripts.ingest.shared import (
    CANONICAL_STATES,
    ThrottledHttpClient,
    canonicalize_state,
    normalize_name,
    normalize_record,
    validate_staged_file,
)

RAW_DIR = Path("data-staging/engineering/raw")
NORM_DIR = Path("data-staging/engineering/normalized")
MANUAL_DIR = Path("data-staging/manual-drop/engineering")
CHECKPOINT_FILE = RAW_DIR / "checkpoint.json"

ENG_KEYWORDS = (
    "engineering",
    "institute of technology",
    "indian institute of technology",
    "national institute of technology",
    "indian institute of information technology",
    "polytechnic",
    "technological university",
    "college of technology",
    "bits ",
    "birla institute of technology",
    "vellore institute of technology",
    "iit ",
    "nit ",
    "iiit ",
)


def is_engineering_inst(name: str) -> bool:
    low = name.lower()
    return any(k in low for k in ENG_KEYWORDS)


def load_checkpoint() -> Dict[str, Any]:
    if CHECKPOINT_FILE.exists():
        return json.loads(CHECKPOINT_FILE.read_text(encoding="utf-8"))
    return {"openalex_done": False, "openalex_pages": 0, "wiki_done_states": []}


def save_checkpoint(cp: Dict[str, Any]) -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    CHECKPOINT_FILE.write_text(json.dumps(cp, indent=2), encoding="utf-8")


def read_manual_drop() -> List[Tuple[str, Dict[str, Any], str]]:
    """Return list of (state_raw, raw_dict, source_label) from manual-drop."""
    results: List[Tuple[str, Dict[str, Any], str]] = []
    if not MANUAL_DIR.exists():
        return results
    for path in sorted(MANUAL_DIR.iterdir()):
        if path.suffix.lower() == ".csv":
            with path.open("r", encoding="utf-8-sig", errors="replace") as f:
                for row in csv.DictReader(f):
                    st = row.get("state") or row.get("State") or ""
                    name = row.get("name") or row.get("Name") or row.get("Institute Name") or ""
                    if name and st:
                        results.append((st, {"name": name, "city": row.get("city") or row.get("City"), "type": row.get("type") or row.get("Type"), "website": row.get("website") or row.get("Website")}, f"manual:{path.name}"))
        elif path.suffix.lower() == ".json":
            data = json.loads(path.read_text(encoding="utf-8"))
            items = data if isinstance(data, list) else data.get("items", [])
            for row in items:
                st = row.get("state") or ""
                if row.get("name") and st:
                    results.append((st, row, f"manual:{path.name}"))
    return results


def fetch_openalex(client: ThrottledHttpClient, cp: Dict[str, Any]) -> List[Tuple[str, Dict[str, Any]]]:
    """Fetch IN institutions from OpenAlex and filter for engineering."""
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    if not cp.get("openalex_done"):
        cursor = "*"
        page = 0
        while cursor and page < 25:
            raw_path = RAW_DIR / f"openalex_page_{page}.json"
            if not raw_path.exists():
                url = f"https://api.openalex.org/institutions?filter=country_code:IN&per-page=200&cursor={urllib.parse.quote(cursor)}"
                body = client.get(url)
                if not body:
                    break
                raw_path.write_bytes(body)
            data = json.loads(raw_path.read_text(encoding="utf-8"))
            cursor = data.get("meta", {}).get("next_cursor")
            page += 1
            cp["openalex_pages"] = page
            save_checkpoint(cp)
            if not data.get("results"):
                break
        cp["openalex_done"] = True
        save_checkpoint(cp)

    items: List[Tuple[str, Dict[str, Any]]] = []
    for p in sorted(RAW_DIR.glob("openalex_page_*.json")):
        data = json.loads(p.read_text(encoding="utf-8"))
        for inst in data.get("results", []):
            name = inst.get("display_name") or ""
            if not is_engineering_inst(name):
                continue
            geo = inst.get("geo") or {}
            region = geo.get("region") or ""
            if not region:
                continue
            items.append((
                region,
                {
                    "name": name,
                    "city": geo.get("city"),
                    "website": inst.get("homepage_url"),
                    "type": inst.get("type"),
                },
            ))
    return items


def fetch_wikipedia(client: ThrottledHttpClient, cp: Dict[str, Any]) -> Dict[str, List[Dict[str, Any]]]:
    """Fetch state engineering college categories from Wikipedia."""
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    cat_file = RAW_DIR / "wiki_root_categories.json"
    if not cat_file.exists():
        url = "https://en.wikipedia.org/w/api.php?action=query&list=categorymembers&cmtitle=Category:Engineering_colleges_in_India_by_state_or_union_territory&cmlimit=500&format=json"
        body = client.get(url)
        if body:
            cat_file.write_bytes(body)

    by_state: Dict[str, List[Dict[str, Any]]] = {}
    if not cat_file.exists():
        return by_state

    root_data = json.loads(cat_file.read_text(encoding="utf-8"))
    subcats = root_data.get("query", {}).get("categorymembers", [])
    done_states = set(cp.get("wiki_done_states", []))

    for sc in subcats:
        title = sc.get("title", "")
        if not title.startswith("Category:Engineering colleges in "):
            continue
        state_raw = title.replace("Category:Engineering colleges in ", "").strip()
        st = canonicalize_state(state_raw)
        if not st:
            continue
        state_slug, _ = st
        raw_path = RAW_DIR / f"wiki_{state_slug}.json"
        if state_slug not in done_states or not raw_path.exists():
            url = (
                "https://en.wikipedia.org/w/api.php?action=query&list=categorymembers"
                f"&cmtitle={urllib.parse.quote(title)}&cmtype=page&cmlimit=500&format=json"
            )
            body = client.get(url)
            if body:
                raw_path.write_bytes(body)
                done_states.add(state_slug)
                cp["wiki_done_states"] = sorted(done_states)
                save_checkpoint(cp)

        if raw_path.exists():
            data = json.loads(raw_path.read_text(encoding="utf-8"))
            members = data.get("query", {}).get("categorymembers", [])
            for m in members:
                mtitle = m.get("title", "")
                if mtitle and not mtitle.startswith("List of "):
                    by_state.setdefault(state_slug, []).append({"name": mtitle})
    return by_state


def main() -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    NORM_DIR.mkdir(parents=True, exist_ok=True)
    fetched_at = datetime.datetime.now(datetime.timezone.utc).isoformat()
    client = ThrottledHttpClient()
    cp = load_checkpoint()

    # 1. Manual drop
    manual_items = read_manual_drop()

    # 2. OpenAlex
    openalex_items = fetch_openalex(client, cp)

    # 3. Wikipedia
    wiki_by_state = fetch_wikipedia(client, cp)

    # Bucket by canonical state_slug
    canonical_pairs = [canonicalize_state(s[0] if isinstance(s, (tuple, list)) else s) for s in CANONICAL_STATES]
    canonical_pairs = [p for p in canonical_pairs if p]
    buckets: Dict[str, List[Tuple[Dict[str, Any], str, str]]] = {slug: [] for slug, _ in canonical_pairs}

    for st_raw, raw, src in manual_items:
        st = canonicalize_state(st_raw)
        if st:
            buckets[st[0]].append((raw, src, "manual-drop"))

    for st_raw, raw in openalex_items:
        st = canonicalize_state(st_raw)
        if st:
            buckets[st[0]].append((raw, "openalex", "https://api.openalex.org/institutions"))

    for slug, items in wiki_by_state.items():
        if slug in buckets:
            for raw in items:
                buckets[slug].append((raw, "wikipedia", "https://en.wikipedia.org/wiki/Category:Engineering_colleges_in_India_by_state_or_union_territory"))

    total_records = 0
    invalid_files = 0
    for slug, state_name in canonical_pairs:
        seen: Dict[str, Dict[str, Any]] = {}
        seq = 1
        for raw, src, src_url in buckets[slug]:
            key = re.sub(r"[^a-z0-9]", "", normalize_name(raw.get("name")).lower())
            if not key or key in seen:
                continue
            rec = normalize_record(
                raw=raw,
                category="engineering",
                state_raw=state_name,
                seq=seq,
                source=src,
                source_url=src_url,
                fetched_at=fetched_at,
            )
            if rec:
                seen[key] = rec
                seq += 1

        records = list(seen.values())
        total_records += len(records)
        out_path = NORM_DIR / f"{slug}.json"
        out_path.write_text(json.dumps(records, indent=2, ensure_ascii=False), encoding="utf-8")
        ok, errs = validate_staged_file(out_path)
        if not ok:
            invalid_files += 1
            print(f"INVALID {out_path}: {errs[:3]}")

    print(f"Done. States: {len(CANONICAL_STATES)}, Total records: {total_records}, Invalid files: {invalid_files}")


if __name__ == "__main__":
    main()
