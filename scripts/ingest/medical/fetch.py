"""Medical colleges ingestion pipeline for EduSelect."""
import csv
import json
import re
import sys
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT))

from scripts.ingest.shared import (
    CANONICAL_STATES,
    ThrottledHttpClient,
    canonicalize_state,
    normalize_record,
    validate_staged_file,
)

RAW_DIR = ROOT / "data-staging" / "medical" / "raw"
NORM_DIR = ROOT / "data-staging" / "medical" / "normalized"
CACHE_DIR = ROOT / "data-staging" / "medical" / "cache"
MANUAL_DROP_DIR = ROOT / "data-staging" / "manual-drop" / "medical"
CHECKPOINT_FILE = ROOT / "data-staging" / "medical" / "checkpoint.json"

WIKI_API_URL = (
    "https://en.wikipedia.org/w/api.php"
    "?action=parse&page=List_of_medical_colleges_in_India&prop=text&format=json"
)
WIKI_SOURCE_URL = "https://en.wikipedia.org/wiki/List_of_medical_colleges_in_India"


class WikiStateTableParser(HTMLParser):
    """Parse state headings (h2/h3) and wikitable rows from Wikipedia HTML."""

    def __init__(self) -> None:
        super().__init__()
        self.current_state: Optional[str] = None
        self.in_heading = False
        self.heading_buf: List[str] = []
        self.in_table = False
        self.in_row = False
        self.in_cell = False
        self.cell_buf: List[str] = []
        self.current_row: List[str] = []
        self.current_table: List[List[str]] = []
        self.state_tables: List[Tuple[str, List[List[str]]]] = []

    def handle_starttag(self, tag: str, attrs: List[Tuple[str, Optional[str]]]) -> None:
        attr_dict = dict(attrs)
        if tag in ("h2", "h3"):
            self.in_heading = True
            self.heading_buf = []
        elif tag == "table" and "wikitable" in (attr_dict.get("class") or ""):
            self.in_table = True
            self.current_table = []
        elif self.in_table and tag == "tr":
            self.in_row = True
            self.current_row = []
        elif self.in_row and tag in ("td", "th"):
            self.in_cell = True
            self.cell_buf = []

    def handle_endtag(self, tag: str) -> None:
        if tag in ("h2", "h3") and self.in_heading:
            self.in_heading = False
            heading = re.sub(r"\[edit\]", "", "".join(self.heading_buf)).strip()
            if heading:
                self.current_state = heading
        elif tag == "table" and self.in_table:
            self.in_table = False
            if self.current_state and self.current_table:
                self.state_tables.append((self.current_state, self.current_table))
            self.current_table = []
        elif tag == "tr" and self.in_row:
            self.in_row = False
            if self.current_row:
                self.current_table.append(self.current_row)
        elif tag in ("td", "th") and self.in_cell:
            self.in_cell = False
            text = re.sub(r"\[\d+\]", "", "".join(self.cell_buf))
            text = re.sub(r"\s+", " ", text).strip()
            self.current_row.append(text)

    def handle_data(self, data: str) -> None:
        if self.in_heading:
            self.heading_buf.append(data)
        elif self.in_cell:
            self.cell_buf.append(data)


def load_checkpoint() -> Dict[str, Any]:
    if CHECKPOINT_FILE.exists():
        return json.loads(CHECKPOINT_FILE.read_text(encoding="utf-8"))
    return {"completed_sources": [], "completed_states": []}


def save_checkpoint(ckpt: Dict[str, Any]) -> None:
    CHECKPOINT_FILE.parent.mkdir(parents=True, exist_ok=True)
    CHECKPOINT_FILE.write_text(json.dumps(ckpt, indent=2), encoding="utf-8")


def parse_wiki_tables(html_text: str) -> Dict[str, List[Dict[str, Any]]]:
    parser = WikiStateTableParser()
    parser.feed(html_text)
    by_state: Dict[str, List[Dict[str, Any]]] = {}

    for heading, rows in parser.state_tables:
        st = canonicalize_state(heading)
        if not st or len(rows) < 2:
            continue
        state_slug, _ = st
        headers = [h.lower() for h in rows[0]]
        name_idx = next((i for i, h in enumerate(headers) if "name" in h or "college" in h), None)
        if name_idx is None:
            continue
        city_idx = next((i for i, h in enumerate(headers) if "location" in h or "city" in h or "place" in h), None)
        type_idx = next((i for i, h in enumerate(headers) if "type" in h or "ownership" in h or "management" in h), None)
        est_idx = next((i for i, h in enumerate(headers) if "est" in h or "year" in h), None)
        univ_idx = next((i for i, h in enumerate(headers) if "univ" in h or "affil" in h), None)

        records = by_state.setdefault(state_slug, [])
        for row in rows[1:]:
            if len(row) <= name_idx:
                continue
            name = row[name_idx].strip()
            if not name or name.lower() in ("total", "name", "college"):
                continue
            records.append({
                "name": name,
                "city": row[city_idx] if city_idx is not None and len(row) > city_idx else None,
                "type": row[type_idx] if type_idx is not None and len(row) > type_idx else None,
                "established": row[est_idx] if est_idx is not None and len(row) > est_idx else None,
                "affiliation": row[univ_idx] if univ_idx is not None and len(row) > univ_idx else None,
                "source": "wikipedia",
                "sourceUrl": WIKI_SOURCE_URL,
            })
    return by_state


def load_manual_drop() -> Dict[str, List[Dict[str, Any]]]:
    by_state: Dict[str, List[Dict[str, Any]]] = {}
    if not MANUAL_DROP_DIR.exists():
        return by_state

    for path in sorted(MANUAL_DROP_DIR.iterdir()):
        if path.suffix.lower() == ".json":
            data = json.loads(path.read_text(encoding="utf-8"))
            items = data if isinstance(data, list) else data.get("items", [])
            for item in items:
                st = canonicalize_state(item.get("state") or item.get("stateSlug"))
                if st:
                    item.setdefault("source", f"manual-drop:{path.name}")
                    item.setdefault("sourceUrl", "https://www.nmc.org.in/")
                    by_state.setdefault(st[0], []).append(item)
        elif path.suffix.lower() == ".csv":
            with path.open("r", encoding="utf-8-sig", newline="") as f:
                for row in csv.DictReader(f):
                    st = canonicalize_state(row.get("state") or row.get("State"))
                    if st:
                        row.setdefault("source", f"manual-drop:{path.name}")
                        row.setdefault("sourceUrl", "https://www.nmc.org.in/")
                        by_state.setdefault(st[0], []).append(row)
    return by_state


def main() -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    NORM_DIR.mkdir(parents=True, exist_ok=True)
    ckpt = load_checkpoint()
    fetched_at = datetime.now(timezone.utc).isoformat()

    client = ThrottledHttpClient(cache_dir=CACHE_DIR, min_interval_sec=1.0)
    raw_wiki_path = RAW_DIR / "wikipedia_medical_colleges.json"

    if "wikipedia" not in ckpt["completed_sources"] or not raw_wiki_path.exists():
        data = client.get(WIKI_API_URL)
        if data:
            raw_wiki_path.write_bytes(data)
            ckpt["completed_sources"].append("wikipedia")
            save_checkpoint(ckpt)

    by_state: Dict[str, List[Dict[str, Any]]] = {}
    if raw_wiki_path.exists():
        wiki_json = json.loads(raw_wiki_path.read_text(encoding="utf-8"))
        html_text = wiki_json.get("parse", {}).get("text", {}).get("*", "")
        by_state = parse_wiki_tables(html_text)

    manual_by_state = load_manual_drop()
    for slug, items in manual_by_state.items():
        by_state.setdefault(slug, []).extend(items)

    total_records = 0
    total_errors = 0
    for state_slug in sorted(CANONICAL_STATES.keys()):
        raw_items = by_state.get(state_slug, [])
        seen_names = set()
        normalized: List[Dict[str, Any]] = []
        seq = 1
        for item in raw_items:
            rec = normalize_record(
                raw=item,
                category="medical",
                state_raw=state_slug,
                seq=seq,
                source=item.get("source", "wikipedia"),
                source_url=item.get("sourceUrl", WIKI_SOURCE_URL),
                fetched_at=fetched_at,
            )
            if not rec:
                continue
            key = rec["name"].lower()
            if key in seen_names:
                continue
            seen_names.add(key)
            normalized.append(rec)
            seq += 1

        out_path = NORM_DIR / f"{state_slug}.json"
        out_path.write_text(json.dumps(normalized, indent=2, ensure_ascii=False), encoding="utf-8")
        count, errs = validate_staged_file(out_path)
        total_records += count
        total_errors += len(errs)
        if errs:
            print(f"VALIDATION ERRORS in {out_path.name}: {errs[:3]}")
        if state_slug not in ckpt["completed_states"]:
            ckpt["completed_states"].append(state_slug)

    save_checkpoint(ckpt)
    print(f"Done. States: {len(CANONICAL_STATES)}, Total records: {total_records}, Validation errors: {total_errors}")


if __name__ == "__main__":
    from scripts.ingest.medical.official_extract import extract
    extract()
