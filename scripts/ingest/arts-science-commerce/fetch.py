"""Ingest Arts, Science & Commerce colleges from UGC 2(f)/12(B) and manual-drop."""
import csv
import json
import re
import sys
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from typing import Any, Dict, List, Optional

ROOT = Path(__file__).resolve().parents[3]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from scripts.ingest.shared.http_client import ThrottledHttpClient
from scripts.ingest.shared.normalizer import normalize_record
from scripts.ingest.shared.states import CANONICAL_STATES, canonicalize_state
from scripts.ingest.shared.validator import validate_staged_file

CATEGORY = "arts-science-commerce"
UGC_URL = "https://www.ugc.gov.in/colleges"

RAW_DIR = ROOT / "data-staging" / CATEGORY / "raw"
NORM_DIR = ROOT / "data-staging" / CATEGORY / "normalized"
MANUAL_DIR = ROOT / "data-staging" / "manual-drop" / CATEGORY
CHECKPOINT_PATH = RAW_DIR / "checkpoint.json"


class UGCTableParser(HTMLParser):
    """Stream-parse <table id="tbl"> rows without loading a full DOM."""

    def __init__(self) -> None:
        super().__init__()
        self.in_table = False
        self.in_tr = False
        self.in_cell = False
        self.headers: List[str] = []
        self.rows: List[List[str]] = []
        self._cur_row: List[str] = []
        self._cur_cell: List[str] = []
        self._is_header_row = False

    def handle_starttag(self, tag: str, attrs: List[tuple]) -> None:
        attr_dict = dict(attrs)
        if tag == "table" and attr_dict.get("id") == "tbl":
            self.in_table = True
        elif self.in_table and tag == "tr":
            self.in_tr = True
            self._cur_row = []
            self._is_header_row = False
        elif self.in_tr and tag in ("td", "th"):
            self.in_cell = True
            self._cur_cell = []
            if tag == "th":
                self._is_header_row = True

    def handle_data(self, data: str) -> None:
        if self.in_cell:
            self._cur_cell.append(data)

    def handle_endtag(self, tag: str) -> None:
        if self.in_cell and tag in ("td", "th"):
            self.in_cell = False
            text = re.sub(r"\s+", " ", "".join(self._cur_cell)).strip()
            self._cur_row.append(text)
        elif self.in_tr and tag == "tr":
            self.in_tr = False
            if self._cur_row:
                if self._is_header_row and not self.headers:
                    self.headers = self._cur_row
                elif not self._is_header_row:
                    self.rows.append(self._cur_row)
        elif self.in_table and tag == "table":
            self.in_table = False


def extract_pincode(text: str) -> Optional[str]:
    if not text:
        return None
    m = re.search(r"\b([1-9][0-9]{5})\b", text)
    return m.group(1) if m else None


def load_checkpoint() -> Dict[str, Any]:
    if CHECKPOINT_PATH.exists():
        try:
            return json.loads(CHECKPOINT_PATH.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {"completed_states": [], "ugc_fetched": False}


def save_checkpoint(cp: Dict[str, Any]) -> None:
    CHECKPOINT_PATH.write_text(json.dumps(cp, indent=2), encoding="utf-8")


def parse_manual_drop() -> List[Dict[str, Any]]:
    records: List[Dict[str, Any]] = []
    if not MANUAL_DIR.exists():
        return records
    for path in sorted(MANUAL_DIR.iterdir()):
        if path.suffix.lower() == ".json":
            data = json.loads(path.read_text(encoding="utf-8"))
            items = data if isinstance(data, list) else data.get("items", [])
            for item in items:
                item["_source"] = f"manual-drop:{path.name}"
                records.append(item)
        elif path.suffix.lower() == ".csv":
            with path.open("r", encoding="utf-8-sig", newline="") as f:
                for row in csv.DictReader(f):
                    row["_source"] = f"manual-drop:{path.name}"
                    records.append(dict(row))
    return records


def main() -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    NORM_DIR.mkdir(parents=True, exist_ok=True)

    cp = load_checkpoint()
    fetched_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    raw_html_path = RAW_DIR / "ugc_colleges.html"

    if not raw_html_path.exists() or not cp.get("ugc_fetched"):
        client = ThrottledHttpClient(cache_dir=RAW_DIR / "http_cache", min_interval_sec=1.0, timeout=60)
        data = client.get(UGC_URL, retries=2, use_cache=True)
        if not data:
            raise RuntimeError(f"Failed to fetch {UGC_URL}")
        raw_html_path.write_bytes(data)
        cp["ugc_fetched"] = True
        save_checkpoint(cp)

    html_text = raw_html_path.read_text(encoding="utf-8", errors="ignore")
    parser = UGCTableParser()
    parser.feed(html_text)

    # Group raw records by canonical state_slug
    by_state: Dict[str, List[Dict[str, Any]]] = {slug: [] for slug in CANONICAL_STATES}
    unmapped_states: Dict[str, int] = {}

    for row in parser.rows:
        if len(row) < 6:
            continue
        # Columns: Sr No, Name of the college, Affiliated To University, College address, District, State, ...
        name = row[1]
        affiliation = row[2] if len(row) > 2 else ""
        address = row[3] if len(row) > 3 else ""
        district = row[4] if len(row) > 4 else ""
        state_raw = row[5] if len(row) > 5 else ""

        st = canonicalize_state(state_raw)
        if not st:
            unmapped_states[state_raw] = unmapped_states.get(state_raw, 0) + 1
            continue
        slug, _ = st
        by_state[slug].append({
            "name": name,
            "affiliation": affiliation,
            "district": district,
            "city": district,
            "pincode": extract_pincode(address),
            "state": state_raw,
            "_source": "UGC 2(f)/12(B)",
            "_source_url": UGC_URL,
        })

    # Merge any manual-drop records
    for item in parse_manual_drop():
        st = canonicalize_state(item.get("state") or item.get("stateSlug"))
        if not st:
            continue
        slug, _ = st
        item.setdefault("_source_url", "https://www.ugc.gov.in/colleges")
        by_state[slug].append(item)

    # Normalize & write per-state JSON files, then validate
    total_records = 0
    total_errors = 0
    for slug in sorted(CANONICAL_STATES):
        out_path = NORM_DIR / f"{slug}.json"
        raw_list = by_state[slug]
        norm_list: List[Dict[str, Any]] = []
        seen_names = set()
        seq = 1
        for raw_rec in raw_list:
            rec = normalize_record(
                raw_rec,
                category=CATEGORY,
                state_raw=slug,
                seq=seq,
                source=raw_rec.get("_source", "UGC 2(f)/12(B)"),
                source_url=raw_rec.get("_source_url", UGC_URL),
                fetched_at=fetched_at,
            )
            if not rec:
                continue
            key = rec["name"].lower()
            if key in seen_names:
                continue
            seen_names.add(key)
            norm_list.append(rec)
            seq += 1

        out_path.write_text(json.dumps(norm_list, indent=2, ensure_ascii=False), encoding="utf-8")
        count, errs = validate_staged_file(out_path)
        total_records += count
        total_errors += len(errs)
        if errs:
            print(f"VALIDATION ERRORS in {slug}: {errs[:3]}")
        if slug not in cp["completed_states"]:
            cp["completed_states"].append(slug)

    save_checkpoint(cp)
    print(f"Done. States: {len(CANONICAL_STATES)}, Total records: {total_records}, Validation errors: {total_errors}")
    if unmapped_states:
        print(f"Unmapped states: {unmapped_states}")


if __name__ == "__main__":
    main()
