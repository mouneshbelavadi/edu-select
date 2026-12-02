"""Fetch, normalize, and validate polytechnic institution records for all 36 Indian states/UTs."""
import csv
import json
import re
import sys
import urllib.parse
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT))

from scripts.ingest.shared.http_client import ThrottledHttpClient
from scripts.ingest.shared.normalizer import normalize_record
from scripts.ingest.shared.states import CANONICAL_STATES, canonicalize_state
from scripts.ingest.shared.validator import validate_staged_file

RAW_DIR = ROOT / "data-staging" / "polytechnic" / "raw"
NORM_DIR = ROOT / "data-staging" / "polytechnic" / "normalized"
MANUAL_DIR = ROOT / "data-staging" / "manual-drop" / "polytechnic"
CHECKPOINT_FILE = RAW_DIR / "checkpoint.json"

WIKIDATA_SPARQL_URL = "https://query.wikidata.org/sparql"
OPENALEX_URL = "https://api.openalex.org/institutions?filter=country_code:IN&search=polytechnic&per-page=100"

WIKIDATA_QUERY = """
SELECT ?item ?itemLabel ?stateLabel ?cityLabel ?website ?inception ?coord WHERE {
  ?item wdt:P17 wd:Q668 .
  ?item wdt:P31/wdt:P279* wd:Q1371037 .
  OPTIONAL { ?item wdt:P131 ?loc . ?loc wdt:P131* ?state . ?state wdt:P31/wdt:P279* wd:Q131541 . }
  OPTIONAL { ?item wdt:P131 ?city . }
  OPTIONAL { ?item wdt:P856 ?website . }
  OPTIONAL { ?item wdt:P571 ?inception . }
  OPTIONAL { ?item wdt:P625 ?coord . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
""".strip()


def load_checkpoint() -> Dict[str, Any]:
    if CHECKPOINT_FILE.exists():
        return json.loads(CHECKPOINT_FILE.read_text(encoding="utf-8"))
    return {"completed_sources": []}


def save_checkpoint(cp: Dict[str, Any]) -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    CHECKPOINT_FILE.write_text(json.dumps(cp, indent=2), encoding="utf-8")


def parse_wkt_point(wkt: Optional[str]) -> tuple[Optional[float], Optional[float]]:
    if not wkt:
        return None, None
    m = re.search(r"Point\(\s*([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)\s*\)", wkt)
    if not m:
        return None, None
    lng, lat = float(m.group(1)), float(m.group(2))
    return lat, lng


def fetch_wikidata(client: ThrottledHttpClient, cp: Dict[str, Any]) -> List[Dict[str, Any]]:
    raw_file = RAW_DIR / "wikidata_polytechnics.json"
    if "wikidata" in cp["completed_sources"] and raw_file.exists():
        data = json.loads(raw_file.read_text(encoding="utf-8"))
    else:
        url = f"{WIKIDATA_SPARQL_URL}?format=json&query={urllib.parse.quote(WIKIDATA_QUERY)}"
        body = client.get(url, use_cache=True)
        if not body:
            return []
        raw_file.write_bytes(body)
        data = json.loads(body.decode("utf-8"))
        cp["completed_sources"].append("wikidata")
        save_checkpoint(cp)

    rows: List[Dict[str, Any]] = []
    seen_uri = set()
    for b in data.get("results", {}).get("bindings", []):
        uri = b.get("item", {}).get("value", "")
        if not uri or uri in seen_uri:
            continue
        seen_uri.add(uri)
        name = b.get("itemLabel", {}).get("value", "")
        if not name or name.startswith("Q") and name[1:].isdigit():
            continue
        state_raw = b.get("stateLabel", {}).get("value") or b.get("cityLabel", {}).get("value") or ""
        lat, lng = parse_wkt_point(b.get("coord", {}).get("value"))
        rows.append({
            "name": name,
            "state": state_raw,
            "city": b.get("cityLabel", {}).get("value"),
            "website": b.get("website", {}).get("value"),
            "establishedYear": b.get("inception", {}).get("value"),
            "lat": lat,
            "lng": lng,
            "source": "wikidata",
            "sourceUrl": uri,
        })
    return rows


def fetch_openalex(client: ThrottledHttpClient, cp: Dict[str, Any]) -> List[Dict[str, Any]]:
    raw_file = RAW_DIR / "openalex_polytechnics.json"
    if "openalex" in cp["completed_sources"] and raw_file.exists():
        data = json.loads(raw_file.read_text(encoding="utf-8"))
    else:
        body = client.get(OPENALEX_URL, use_cache=True)
        if not body:
            return []
        raw_file.write_bytes(body)
        data = json.loads(body.decode("utf-8"))
        cp["completed_sources"].append("openalex")
        save_checkpoint(cp)

    rows: List[Dict[str, Any]] = []
    for item in data.get("results", []):
        geo = item.get("geo") or {}
        rows.append({
            "name": item.get("display_name"),
            "state": geo.get("region") or "",
            "city": geo.get("city"),
            "website": item.get("homepage_url"),
            "lat": geo.get("latitude"),
            "lng": geo.get("longitude"),
            "source": "openalex",
            "sourceUrl": item.get("id") or OPENALEX_URL,
        })
    return rows


def load_manual_drop() -> List[Dict[str, Any]]:
    if not MANUAL_DIR.exists():
        return []
    rows: List[Dict[str, Any]] = []
    for path in sorted(MANUAL_DIR.iterdir()):
        if path.suffix.lower() == ".json":
            data = json.loads(path.read_text(encoding="utf-8"))
            items = data if isinstance(data, list) else data.get("items", [])
            for it in items:
                it.setdefault("source", "manual-drop")
                it.setdefault("sourceUrl", "https://facilities.aicte-india.org/")
                rows.append(it)
        elif path.suffix.lower() == ".csv":
            with path.open("r", encoding="utf-8-sig", newline="") as f:
                for row in csv.DictReader(f):
                    row.setdefault("source", "manual-drop")
                    row.setdefault("sourceUrl", "https://facilities.aicte-india.org/")
                    rows.append(row)
    return rows


def main() -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    NORM_DIR.mkdir(parents=True, exist_ok=True)
    cp = load_checkpoint()
    client = ThrottledHttpClient(cache_dir=RAW_DIR / "http_cache", min_interval_sec=1.0)
    fetched_at = datetime.now(timezone.utc).isoformat()

    raw_rows: List[Dict[str, Any]] = []
    raw_rows.extend(load_manual_drop())
    raw_rows.extend(fetch_wikidata(client, cp))
    raw_rows.extend(fetch_openalex(client, cp))

    by_state: Dict[str, List[Dict[str, Any]]] = {slug: [] for slug in CANONICAL_STATES}
    seen_keys: set[tuple[str, str]] = set()

    for r in raw_rows:
        st = canonicalize_state(r.get("state"))
        if not st:
            continue
        slug, _ = st
        name = (r.get("name") or "").strip()
        if not name:
            continue
        key = (slug, re.sub(r"[^a-z0-9]+", "", name.lower()))
        if key in seen_keys:
            continue
        seen_keys.add(key)
        seq = len(by_state[slug]) + 1
        norm = normalize_record(
            raw=r,
            category="polytechnic",
            state_raw=slug,
            seq=seq,
            source=r.get("source", "wikidata"),
            source_url=r.get("sourceUrl", WIKIDATA_SPARQL_URL),
            fetched_at=fetched_at,
        )
        if norm:
            by_state[slug].append(norm)

    total = 0
    total_errors = 0
    for slug in CANONICAL_STATES:
        out_path = NORM_DIR / f"{slug}.json"
        out_path.write_text(json.dumps(by_state[slug], indent=2, ensure_ascii=False), encoding="utf-8")
        count, errs = validate_staged_file(out_path)
        total += count
        total_errors += len(errs)
        if errs:
            print(f"VALIDATION ERRORS in {slug}: {errs[:3]}")

    print(f"Done. Total polytechnic records: {total}, validation errors: {total_errors}")


if __name__ == "__main__":
    main()
