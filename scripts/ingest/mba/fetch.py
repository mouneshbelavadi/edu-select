"""MBA / Management institutions ingest script for EduSelect.

Sources:
1. Manual drop: data-staging/manual-drop/mba/ (.csv, .json)
2. OpenAlex Institutions API (country_code:IN, management/business queries)
3. Wikipedia MediaWiki API (Category:Business_schools_in_India & state subcategories)

Outputs:
- Raw responses: data-staging/mba/raw/
- Normalized per-state JSON (all 36 states/UTs): data-staging/mba/normalized/<state-slug>.json
"""
import csv
import json
import sys
import urllib.parse
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT))

from scripts.ingest.shared import (
    CANONICAL_STATES,
    ThrottledHttpClient,
    canonicalize_state,
    normalize_name,
    normalize_record,
    validate_staged_file,
)

CATEGORY = "mba"
RAW_DIR = ROOT / "data-staging" / "mba" / "raw"
NORM_DIR = ROOT / "data-staging" / "mba" / "normalized"
MANUAL_DIR = ROOT / "data-staging" / "manual-drop" / "mba"
CHECKPOINT_PATH = RAW_DIR / "checkpoint.json"


def load_checkpoint() -> Dict[str, Any]:
    if CHECKPOINT_PATH.exists():
        try:
            return json.loads(CHECKPOINT_PATH.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {"completed_steps": []}


def save_checkpoint(cp: Dict[str, Any]) -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    CHECKPOINT_PATH.write_text(json.dumps(cp, indent=2), encoding="utf-8")


def ingest_manual_drop(fetched_at: str) -> List[Tuple[str, Dict[str, Any], str, str]]:
    """Read .csv and .json files from data-staging/manual-drop/mba/."""
    records: List[Tuple[str, Dict[str, Any], str, str]] = []
    if not MANUAL_DIR.exists():
        return records

    for path in sorted(MANUAL_DIR.iterdir()):
        if path.suffix.lower() == ".csv":
            with path.open("r", encoding="utf-8-sig", newline="") as f:
                reader = csv.DictReader(f)
                for row in reader:
                    st = canonicalize_state(row.get("state") or row.get("State"))
                    if st and (row.get("name") or row.get("Name") or row.get("Institute Name")):
                        raw = {
                            "name": row.get("name") or row.get("Name") or row.get("Institute Name"),
                            "city": row.get("city") or row.get("City"),
                            "district": row.get("district") or row.get("District"),
                            "pincode": row.get("pincode") or row.get("Pincode"),
                            "type": row.get("type") or row.get("Type") or row.get("Management"),
                            "website": row.get("website") or row.get("Website"),
                            "aicteId": row.get("aicteId") or row.get("AICTE ID"),
                        }
                        records.append((st[0], raw, f"manual-drop:{path.name}", "https://www.aicte-india.org/"))
        elif path.suffix.lower() == ".json":
            try:
                data = json.loads(path.read_text(encoding="utf-8"))
                items = data if isinstance(data, list) else data.get("items", [])
                for row in items:
                    st = canonicalize_state(row.get("state") or row.get("stateSlug"))
                    if st and row.get("name"):
                        records.append((st[0], row, f"manual-drop:{path.name}", row.get("sourceUrl") or "https://www.aicte-india.org/"))
            except Exception:
                continue
    return records


def fetch_openalex(client: ThrottledHttpClient, cp: Dict[str, Any]) -> List[Tuple[str, Dict[str, Any], str, str]]:
    """Fetch Indian management/business institutions from OpenAlex API."""
    queries = ["management", "business school", "institute of management"]
    records: List[Tuple[str, Dict[str, Any], str, str]] = []

    for q in queries:
        step_key = f"openalex:{q}"
        raw_file = RAW_DIR / f"openalex_{q.replace(' ', '_')}.json"
        if step_key in cp["completed_steps"] and raw_file.exists():
            data = json.loads(raw_file.read_text(encoding="utf-8"))
        else:
            encoded_q = urllib.parse.quote(q)
            url = f"https://api.openalex.org/institutions?filter=country_code:IN&search={encoded_q}&per-page=200"
            body = client.get(url)
            if not body:
                continue
            data = json.loads(body.decode("utf-8"))
            raw_file.write_text(json.dumps(data, indent=2), encoding="utf-8")
            cp["completed_steps"].append(step_key)
            save_checkpoint(cp)

        for inst in data.get("results", []):
            geo = inst.get("geo") or {}
            st = canonicalize_state(geo.get("region"))
            if not st:
                continue
            name = inst.get("display_name")
            if not name:
                continue
            raw = {
                "name": name,
                "city": geo.get("city"),
                "type": inst.get("type"),
                "website": inst.get("homepage_url"),
                "lat": geo.get("latitude"),
                "lng": geo.get("longitude"),
                "coursesOffered": ["MBA/PGDM"],
            }
            records.append((st[0], raw, "openalex", inst.get("id") or "https://api.openalex.org/institutions"))

    return records


def fetch_wikipedia(client: ThrottledHttpClient, cp: Dict[str, Any]) -> List[Tuple[str, Dict[str, Any], str, str]]:
    """Fetch state-categorized business schools from Wikipedia MediaWiki API."""
    records: List[Tuple[str, Dict[str, Any], str, str]] = []
    subcat_file = RAW_DIR / "wiki_subcats.json"

    if "wiki:subcats" in cp["completed_steps"] and subcat_file.exists():
        subcats_data = json.loads(subcat_file.read_text(encoding="utf-8"))
    else:
        url = (
            "https://en.wikipedia.org/w/api.php?action=query&list=categorymembers"
            "&cmtitle=Category:Business_schools_in_India&cmtype=subcat&cmlimit=200&format=json"
        )
        body = client.get(url)
        if not body:
            return records
        subcats_data = json.loads(body.decode("utf-8"))
        subcat_file.write_text(json.dumps(subcats_data, indent=2), encoding="utf-8")
        cp["completed_steps"].append("wiki:subcats")
        save_checkpoint(cp)

    subcats = subcats_data.get("query", {}).get("categorymembers", [])
    for sc in subcats:
        title = sc.get("title", "")
        if not title.startswith("Category:Business schools in "):
            continue
        state_part = title.replace("Category:Business schools in ", "").strip()
        st = canonicalize_state(state_part)
        if not st:
            continue
        state_slug = st[0]
        step_key = f"wiki:{state_slug}"
        raw_file = RAW_DIR / f"wiki_{state_slug}.json"

        if step_key in cp["completed_steps"] and raw_file.exists():
            pages_data = json.loads(raw_file.read_text(encoding="utf-8"))
        else:
            cmtitle = urllib.parse.quote(title)
            url = (
                f"https://en.wikipedia.org/w/api.php?action=query&list=categorymembers"
                f"&cmtitle={cmtitle}&cmtype=page&cmlimit=500&format=json"
            )
            body = client.get(url)
            if not body:
                continue
            pages_data = json.loads(body.decode("utf-8"))
            raw_file.write_text(json.dumps(pages_data, indent=2), encoding="utf-8")
            cp["completed_steps"].append(step_key)
            save_checkpoint(cp)

        for page in pages_data.get("query", {}).get("categorymembers", []):
            pname = page.get("title", "")
            if not pname or pname.startswith(("List of ", "Template:", "Category:")):
                continue
            page_url = f"https://en.wikipedia.org/wiki/{urllib.parse.quote(pname.replace(' ', '_'))}"
            raw = {
                "name": pname,
                "coursesOffered": ["MBA/PGDM"],
            }
            records.append((state_slug, raw, "wikipedia", page_url))

    return records


def main() -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    NORM_DIR.mkdir(parents=True, exist_ok=True)
    fetched_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    cp = load_checkpoint()
    client = ThrottledHttpClient(cache_dir=RAW_DIR / "http_cache", min_interval_sec=1.0, timeout=20)

    all_raw: List[Tuple[str, Dict[str, Any], str, str]] = []
    all_raw.extend(ingest_manual_drop(fetched_at))
    all_raw.extend(fetch_openalex(client, cp))
    all_raw.extend(fetch_wikipedia(client, cp))

    by_state: Dict[str, List[Dict[str, Any]]] = {slug: [] for slug in CANONICAL_STATES}
    seen: set[Tuple[str, str]] = set()

    for state_slug, raw, source, source_url in all_raw:
        if state_slug not in by_state:
            continue
        norm_name = normalize_name(raw.get("name")).lower()
        if not norm_name:
            continue
        key = (norm_name, state_slug)
        if key in seen:
            continue
        seen.add(key)

        seq = len(by_state[state_slug]) + 1
        rec = normalize_record(
            raw=raw,
            category=CATEGORY,
            state_raw=state_slug,
            seq=seq,
            source=source,
            source_url=source_url,
            fetched_at=fetched_at,
        )
        if rec:
            by_state[state_slug].append(rec)

    total_records = 0
    total_errors = 0
    for state_slug in sorted(CANONICAL_STATES):
        out_path = NORM_DIR / f"{state_slug}.json"
        out_path.write_text(json.dumps(by_state[state_slug], indent=2, ensure_ascii=False), encoding="utf-8")
        count, errs = validate_staged_file(out_path)
        total_records += count
        total_errors += len(errs)
        if errs:
            print(f"[WARN] {state_slug}: {len(errs)} validation errors: {errs[:3]}")

    print(f"Done. States: {len(CANONICAL_STATES)}, Total records: {total_records}, Validation errors: {total_errors}")


if __name__ == "__main__":
    main()
