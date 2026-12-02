"""Law institutions ingest script for EduSelect.

Fetches from verified public sources (Wikipedia NLU list, Wikipedia List of law
schools in India, OpenAlex Institutions API) and optional manual-drop files,
normalizes records for all 36 Indian States/UTs, and validates output.
"""
import csv
import datetime
import html
import json
import re
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

ROOT = Path(__file__).resolve().parents[3]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from scripts.ingest.shared.http_client import ThrottledHttpClient
from scripts.ingest.shared.ids import slugify
from scripts.ingest.shared.normalizer import normalize_name, normalize_record
from scripts.ingest.shared.states import CANONICAL_STATES, canonicalize_state
from scripts.ingest.shared.validator import validate_staged_file

RAW_DIR = ROOT / "data-staging" / "law" / "raw"
NORM_DIR = ROOT / "data-staging" / "law" / "normalized"
MANUAL_DIR = ROOT / "data-staging" / "manual-drop" / "law"
CHECKPOINT_PATH = ROOT / "data-staging" / "law" / "checkpoint.json"

WIKI_NLU_URL = "https://en.wikipedia.org/wiki/National_Law_Universities"
WIKI_LIST_URL = "https://en.wikipedia.org/wiki/List_of_law_schools_in_India"
OPENALEX_URL = (
    "https://api.openalex.org/institutions"
    "?filter=country_code:IN,type:education&search=law&per-page=200"
)

_TAG_RE = re.compile(r"<[^>]+>")
_REF_RE = re.compile(r"\[\d+\]|\[citation needed\]", re.I)


def _clean_html(text: str) -> str:
    s = _TAG_RE.sub(" ", text)
    s = html.unescape(s)
    s = _REF_RE.sub("", s)
    return re.sub(r"\s+", " ", s).strip()


def _load_checkpoint() -> Dict[str, Any]:
    if CHECKPOINT_PATH.exists():
        try:
            return json.loads(CHECKPOINT_PATH.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {"completed": []}


def _save_checkpoint(cp: Dict[str, Any]) -> None:
    CHECKPOINT_PATH.parent.mkdir(parents=True, exist_ok=True)
    CHECKPOINT_PATH.write_text(json.dumps(cp, indent=2), encoding="utf-8")


def _parse_wiki_tables(html_text: str) -> List[Tuple[str, List[Dict[str, str]]]]:
    """Extract (preceding_heading, rows) for wikitables."""
    results: List[Tuple[str, List[Dict[str, str]]]] = []
    # Find headings and tables in order
    tokens = re.split(
        r"(<h[23][^>]*>.*?</h[23]>|<table[^>]*class=\"[^\"]*wikitable[^\"]*\"[^>]*>.*?</table>)",
        html_text,
        flags=re.S | re.I,
    )
    current_heading = ""
    for tok in tokens:
        if tok.startswith("<h2") or tok.startswith("<h3"):
            current_heading = _clean_html(tok).replace("[edit]", "").strip()
        elif tok.startswith("<table"):
            rows_html = re.findall(r"<tr[^>]*>(.*?)</tr>", tok, flags=re.S | re.I)
            if not rows_html:
                continue
            headers = [
                _clean_html(h).lower()
                for h in re.findall(r"<th[^>]*>(.*?)</th>", rows_html[0], flags=re.S | re.I)
            ]
            if not headers:
                continue
            parsed_rows: List[Dict[str, str]] = []
            for r_html in rows_html[1:]:
                cells = re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", r_html, flags=re.S | re.I)
                if not cells:
                    continue
                row_dict: Dict[str, str] = {}
                for idx, cell in enumerate(cells):
                    key = headers[idx] if idx < len(headers) else f"col_{idx}"
                    row_dict[key] = _clean_html(cell)
                parsed_rows.append(row_dict)
            if parsed_rows:
                results.append((current_heading, parsed_rows))
    return results


def _extract_wiki_nlu(html_text: str) -> List[Dict[str, Any]]:
    records: List[Dict[str, Any]] = []
    for _heading, rows in _parse_wiki_tables(html_text):
        for r in rows:
            name = (
                r.get("name")
                or r.get("university")
                or r.get("national law university")
                or ""
            )
            state = r.get("state") or r.get("state/ut") or ""
            city = r.get("city") or r.get("location") or ""
            est = r.get("established") or r.get("estd.") or r.get("year") or ""
            if not name or not state:
                continue
            if not canonicalize_state(state):
                continue
            records.append(
                {
                    "name": name,
                    "state": state,
                    "city": city,
                    "type": "Government",
                    "establishedYear": est,
                    "coursesOffered": ["LLB", "BA LLB", "LLM"],
                    "source": "wikipedia-nlu",
                    "sourceUrl": WIKI_NLU_URL,
                }
            )
    return records


def _extract_wiki_list(html_text: str) -> List[Dict[str, Any]]:
    records: List[Dict[str, Any]] = []
    for heading, rows in _parse_wiki_tables(html_text):
        heading_state = canonicalize_state(heading)
        for r in rows:
            name = (
                r.get("name")
                or r.get("institution")
                or r.get("college")
                or r.get("school")
                or r.get("university")
                or r.get("law school")
                or ""
            )
            if not name:
                # Fallback to first non-numeric column
                for k, v in r.items():
                    if v and not v.isdigit() and len(v) > 4:
                        name = v
                        break
            state = r.get("state") or r.get("state/ut") or (heading if heading_state else "")
            city = r.get("city") or r.get("location") or r.get("place") or ""
            aff = r.get("affiliation") or r.get("university") or ""
            est = r.get("established") or r.get("estd") or ""
            if not name or not state:
                continue
            if not canonicalize_state(state):
                continue
            records.append(
                {
                    "name": name,
                    "state": state,
                    "city": city,
                    "affiliation": aff if aff != name else None,
                    "establishedYear": est,
                    "coursesOffered": ["LLB", "BA LLB"],
                    "source": "wikipedia-law-schools",
                    "sourceUrl": WIKI_LIST_URL,
                }
            )
    return records


def _extract_openalex(data: Dict[str, Any]) -> List[Dict[str, Any]]:
    records: List[Dict[str, Any]] = []
    for item in data.get("results", []):
        name = item.get("display_name") or ""
        if "law" not in name.lower() and "legal" not in name.lower():
            continue
        geo = item.get("geo") or {}
        region = geo.get("region") or ""
        if not canonicalize_state(region):
            continue
        records.append(
            {
                "name": name,
                "state": region,
                "city": geo.get("city"),
                "website": item.get("homepage_url"),
                "lat": geo.get("latitude"),
                "lng": geo.get("longitude"),
                "coursesOffered": ["LLB", "LLM"],
                "source": "openalex",
                "sourceUrl": item.get("id") or OPENALEX_URL,
            }
        )
    return records


def _load_manual_drop() -> List[Dict[str, Any]]:
    records: List[Dict[str, Any]] = []
    if not MANUAL_DIR.exists():
        return records
    for path in sorted(MANUAL_DIR.iterdir()):
        if path.suffix.lower() == ".json":
            try:
                data = json.loads(path.read_text(encoding="utf-8"))
                items = data if isinstance(data, list) else data.get("items", [])
                for it in items:
                    if isinstance(it, dict):
                        it.setdefault("source", f"manual-drop:{path.name}")
                        it.setdefault("sourceUrl", "https://www.barcouncilofindia.org/")
                        records.append(it)
            except Exception as e:
                print(f"[warn] failed to read {path.name}: {e}")
        elif path.suffix.lower() == ".csv":
            try:
                with path.open("r", encoding="utf-8-sig", newline="") as f:
                    for row in csv.DictReader(f):
                        row.setdefault("source", f"manual-drop:{path.name}")
                        row.setdefault("sourceUrl", "https://www.barcouncilofindia.org/")
                        records.append(row)
            except Exception as e:
                print(f"[warn] failed to read {path.name}: {e}")
    return records


def main() -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    NORM_DIR.mkdir(parents=True, exist_ok=True)
    cp = _load_checkpoint()
    client = ThrottledHttpClient(cache_dir=RAW_DIR / "http_cache", min_interval_sec=1.0)
    fetched_at = datetime.datetime.now(datetime.timezone.utc).isoformat()

    raw_records: List[Dict[str, Any]] = []

    # 1. Wikipedia NLU list
    nlu_file = RAW_DIR / "wiki_nlu.html"
    if "wiki_nlu" not in cp["completed"] or not nlu_file.exists():
        data = client.get(WIKI_NLU_URL)
        if data:
            nlu_file.write_bytes(data)
            cp["completed"].append("wiki_nlu")
            _save_checkpoint(cp)
    if nlu_file.exists():
        raw_records.extend(_extract_wiki_nlu(nlu_file.read_text(encoding="utf-8", errors="ignore")))

    # 2. Wikipedia List of law schools in India
    list_file = RAW_DIR / "wiki_law_schools.html"
    if "wiki_law_schools" not in cp["completed"] or not list_file.exists():
        data = client.get(WIKI_LIST_URL)
        if data:
            list_file.write_bytes(data)
            cp["completed"].append("wiki_law_schools")
            _save_checkpoint(cp)
    if list_file.exists():
        raw_records.extend(_extract_wiki_list(list_file.read_text(encoding="utf-8", errors="ignore")))

    # 3. OpenAlex Institutions API
    oa_file = RAW_DIR / "openalex_law.json"
    if "openalex" not in cp["completed"] or not oa_file.exists():
        data = client.get(OPENALEX_URL)
        if data:
            oa_file.write_bytes(data)
            cp["completed"].append("openalex")
            _save_checkpoint(cp)
    if oa_file.exists():
        try:
            oa_json = json.loads(oa_file.read_text(encoding="utf-8"))
            raw_records.extend(_extract_openalex(oa_json))
        except Exception as e:
            print(f"[warn] failed to parse openalex_law.json: {e}")

    # 4. Manual drop
    raw_records.extend(_load_manual_drop())

    # Deduplicate and group by stateSlug
    by_state: Dict[str, Dict[str, Dict[str, Any]]] = {slug: {} for slug in CANONICAL_STATES}
    for rec in raw_records:
        st = canonicalize_state(rec.get("state"))
        name = normalize_name(rec.get("name"))
        if not st or not name:
            continue
        state_slug, _ = st
        key = slugify(name)
        if not key:
            continue
        existing = by_state[state_slug].get(key)
        if existing is None:
            by_state[state_slug][key] = dict(rec)
        else:
            # Merge missing fields
            for field in ("city", "district", "pincode", "type", "affiliation", "website", "establishedYear", "lat", "lng"):
                if not existing.get(field) and rec.get(field):
                    existing[field] = rec[field]

    total_records = 0
    total_errors = 0
    for state_slug in sorted(CANONICAL_STATES.keys()):
        items_raw = list(by_state[state_slug].values())
        normalized_items: List[Dict[str, Any]] = []
        for idx, raw in enumerate(items_raw, start=1):
            norm = normalize_record(
                raw=raw,
                category="law",
                state_raw=state_slug,
                seq=idx,
                source=raw.get("source", "unknown"),
                source_url=raw.get("sourceUrl", WIKI_LIST_URL),
                fetched_at=fetched_at,
            )
            if norm:
                normalized_items.append(norm)

        out_path = NORM_DIR / f"{state_slug}.json"
        out_path.write_text(json.dumps(normalized_items, indent=2, ensure_ascii=False), encoding="utf-8")
        count, errs = validate_staged_file(out_path)
        total_records += count
        total_errors += len(errs)
        if errs:
            print(f"[error] {state_slug}: {errs[:3]}")

    print(f"Done. States: {len(CANONICAL_STATES)}, Total records: {total_records}, Validation errors: {total_errors}")


if __name__ == "__main__":
    main()
