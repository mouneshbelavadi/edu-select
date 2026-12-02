"""BBA / BMS / BBM / BBA(Hons) institution ingestion script."""
import csv
import html as html_lib
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

ROOT = Path(__file__).resolve().parents[3]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from scripts.ingest.shared import (
    CANONICAL_STATES,
    ThrottledHttpClient,
    canonicalize_state,
    normalize_record,
    validate_staged_file,
)

RAW_DIR = ROOT / "data-staging" / "bba" / "raw"
NORM_DIR = ROOT / "data-staging" / "bba" / "normalized"
MANUAL_DIR = ROOT / "data-staging" / "manual-drop" / "bba"
CHECKPOINT_PATH = ROOT / "data-staging" / "bba" / "checkpoint.json"
REPORT_PATH = ROOT / "data-staging" / "bba" / "REPORT.md"

UGC_URL = "https://www.ugc.gov.in/colleges"
OPENALEX_URL = "https://api.openalex.org/institutions?filter=country_code:IN&per-page=200"

_BBA_INCLUDE_RE = re.compile(
    r"\b(bba|bms|bbm|management|business|commerce|administration|finance|marketing|"
    r"arts\s*(?:&|and)\s*commerce|arts,?\s*science\s*(?:&|and)\s*commerce|"
    r"arts\s*(?:&|and)\s*science|degree\s+college)\b",
    re.I,
)
_BBA_EXCLUDE_RE = re.compile(
    r"\b(medical|dental|ayurved|homeopath|nursing|pharmacy|pharmaceutical|"
    r"polytechnic|iti|b\.?ed|teacher\s+training|law\s+college|veterinary|agriculture)\b",
    re.I,
)
_PIN_RE = re.compile(r"\b([1-9][0-9]{5})\b")
_TR_RE = re.compile(r"<tr[^>]*>(.*?)</tr>", re.S | re.I)
_TD_RE = re.compile(r"<t[dh][^>]*>(.*?)</t[dh]>", re.S | re.I)
_TAG_RE = re.compile(r"<[^>]+>")


def _clean_cell(raw: str) -> str:
    txt = _TAG_RE.sub(" ", raw)
    txt = html_lib.unescape(txt)
    return re.sub(r"\s+", " ", txt).strip()


def load_checkpoint() -> Dict[str, Any]:
    if CHECKPOINT_PATH.exists():
        return json.loads(CHECKPOINT_PATH.read_text(encoding="utf-8"))
    return {"ugc_done": False, "openalex_pages": 0}


def save_checkpoint(cp: Dict[str, Any]) -> None:
    CHECKPOINT_PATH.parent.mkdir(parents=True, exist_ok=True)
    CHECKPOINT_PATH.write_text(json.dumps(cp, indent=2), encoding="utf-8")


def parse_ugc_html(html_text: str) -> List[Dict[str, Any]]:
    records: List[Dict[str, Any]] = []
    for tr in _TR_RE.findall(html_text):
        cells = [_clean_cell(c) for c in _TD_RE.findall(tr)]
        if len(cells) < 11 or cells[0].lower() == "sr no":
            continue
        name, affil, addr, district, state_raw, _status, year, _upto, govt, aided = cells[1:11]
        if not name or not state_raw:
            continue
        if _BBA_EXCLUDE_RE.search(name):
            continue
        if not _BBA_INCLUDE_RE.search(name):
            continue
        pin_m = _PIN_RE.search(addr)
        mgmt_type = f"{govt} {aided}".strip()
        records.append({
            "name": name,
            "state": state_raw,
            "district": district or None,
            "city": district or None,
            "pincode": pin_m.group(1) if pin_m else None,
            "affiliation": affil or None,
            "established": year or None,
            "managementType": mgmt_type or None,
            "source": "UGC Colleges Directory",
            "sourceUrl": UGC_URL,
        })
    return records


def fetch_ugc(client: ThrottledHttpClient, cp: Dict[str, Any]) -> List[Dict[str, Any]]:
    raw_file = RAW_DIR / "ugc_colleges.html"
    if not raw_file.exists() or not cp.get("ugc_done"):
        raw_bytes = client.get(UGC_URL)
        if raw_bytes:
            raw_file.write_bytes(raw_bytes)
            cp["ugc_done"] = True
            save_checkpoint(cp)
    if not raw_file.exists():
        return []
    return parse_ugc_html(raw_file.read_text(encoding="utf-8", errors="replace"))


def fetch_openalex(client: ThrottledHttpClient, cp: Dict[str, Any], max_pages: int = 5) -> List[Dict[str, Any]]:
    records: List[Dict[str, Any]] = []
    for page in range(1, max_pages + 1):
        raw_file = RAW_DIR / f"openalex_p{page}.json"
        if not raw_file.exists():
            raw_bytes = client.get(f"{OPENALEX_URL}&page={page}")
            if not raw_bytes:
                break
            data = json.loads(raw_bytes.decode("utf-8"))
            raw_file.write_text(json.dumps(data, indent=2), encoding="utf-8")
            cp["openalex_pages"] = page
            save_checkpoint(cp)
        else:
            data = json.loads(raw_file.read_text(encoding="utf-8"))
        for inst in data.get("results", []):
            name = inst.get("display_name") or ""
            if _BBA_EXCLUDE_RE.search(name) or not _BBA_INCLUDE_RE.search(name):
                continue
            geo = inst.get("geo") or {}
            state_raw = geo.get("region")
            if not state_raw:
                continue
            records.append({
                "name": name,
                "state": state_raw,
                "city": geo.get("city"),
                "website": inst.get("homepage_url"),
                "type": inst.get("type"),
                "source": "OpenAlex",
                "sourceUrl": inst.get("id") or OPENALEX_URL,
            })
    return records


def load_manual_drop() -> List[Dict[str, Any]]:
    records: List[Dict[str, Any]] = []
    if not MANUAL_DIR.exists():
        return records
    for path in sorted(MANUAL_DIR.iterdir()):
        if path.suffix.lower() == ".json":
            data = json.loads(path.read_text(encoding="utf-8"))
            items = data if isinstance(data, list) else data.get("items", [])
            for item in items:
                item.setdefault("source", f"manual-drop/{path.name}")
                item.setdefault("sourceUrl", "https://www.aicte-india.org/")
                records.append(item)
        elif path.suffix.lower() == ".csv":
            with path.open("r", encoding="utf-8-sig", newline="") as f:
                for row in csv.DictReader(f):
                    row.setdefault("source", f"manual-drop/{path.name}")
                    row.setdefault("sourceUrl", "https://www.aicte-india.org/")
                    records.append(row)
    return records


def main() -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    NORM_DIR.mkdir(parents=True, exist_ok=True)
    cp = load_checkpoint()
    client = ThrottledHttpClient(min_interval_sec=1.0, timeout=30)
    fetched_at = datetime.now(timezone.utc).isoformat()

    raw_records: List[Dict[str, Any]] = []
    raw_records.extend(load_manual_drop())
    raw_records.extend(fetch_ugc(client, cp))
    raw_records.extend(fetch_openalex(client, cp, max_pages=5))

    by_state: Dict[str, List[Dict[str, Any]]] = {slug: [] for slug in CANONICAL_STATES}
    seen_keys: set = set()

    for raw in raw_records:
        st = canonicalize_state(raw.get("state"))
        if not st:
            continue
        slug, _ = st
        dedup_key = (slug, re.sub(r"\W+", "", str(raw.get("name", "")).lower()))
        if not dedup_key[1] or dedup_key in seen_keys:
            continue
        seen_keys.add(dedup_key)
        seq = len(by_state[slug]) + 1
        norm = normalize_record(
            raw=raw,
            category="bba",
            state_raw=slug,
            seq=seq,
            source=raw.get("source", "UGC Colleges Directory"),
            source_url=raw.get("sourceUrl", UGC_URL),
            fetched_at=fetched_at,
        )
        if norm:
            by_state[slug].append(norm)

    total_records = 0
    total_errors = 0
    field_keys = ["city", "district", "pincode", "type", "affiliation", "website", "established"]
    field_counts = {k: 0 for k in field_keys}

    for slug in CANONICAL_STATES:
        out_path = NORM_DIR / f"{slug}.json"
        out_path.write_text(json.dumps(by_state[slug], indent=2, ensure_ascii=False), encoding="utf-8")
        count, errs = validate_staged_file(out_path)
        total_records += count
        total_errors += len(errs)
        for rec in by_state[slug]:
            for k in field_keys:
                if rec.get(k):
                    field_counts[k] += 1

    lines = [
        "# BBA / BMS / BBM / BBA(Hons) Ingestion Report",
        "",
        f"- **Generated at**: {fetched_at}",
        f"- **Total normalized records**: {total_records}",
        f"- **Validation errors**: {total_errors}",
        "- **Sources used**: UGC Colleges Directory (`https://www.ugc.gov.in/colleges`), OpenAlex (`https://api.openalex.org/institutions?filter=country_code:IN`), Manual Drop (`data-staging/manual-drop/bba/`)",
        "- **Blocked / Unavailable sources**: AICTE Approved Institutes (`404 Not Found`), NIRF 2024 College & Management (`403 Forbidden`)",
        "",
        "## Field Coverage",
        "",
        "| Field | Filled | % |",
        "| --- | ---: | ---: |",
    ]
    for k in field_keys:
        pct = (field_counts[k] / total_records * 100.0) if total_records else 0.0
        lines.append(f"| `{k}` | {field_counts[k]} | {pct:.1f}% |")

    lines.extend([
        "",
        "## Per-State Counts (All 36 States/UTs)",
        "",
        "| State / UT | Slug | Count |",
        "| --- | --- | ---: |",
    ])
    for slug, name in CANONICAL_STATES.items():
        lines.append(f"| {name} | `{slug}` | {len(by_state[slug])} |")

    lines.extend([
        "",
        "## Manual-Download Instructions (`data-staging/manual-drop/bba/`)",
        "",
        "If you want to supplement with AICTE Management UG or NIRF Management/College exports:",
        "1. Download the CSV/JSON export from AICTE (`facilities.aicte-india.org`) or NIRF (`nirfindia.org`) in a browser.",
        "2. Place the `.csv` or `.json` file(s) inside `data-staging/manual-drop/bba/` with columns `name`, `state`, and optional `city`, `district`, `pincode`, `type`, `affiliation`, `website`, `established`.",
        "3. Re-run `python scripts/ingest/bba/fetch.py`.",
    ])

    REPORT_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Done: {total_records} records across 36 states/UTs, {total_errors} validation errors.")


if __name__ == "__main__":
    main()
