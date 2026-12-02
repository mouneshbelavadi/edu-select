"""Architecture institutions ingestion pipeline (COA / eCOA 2026-27 + manual-drop)."""
from __future__ import annotations

import csv
import json
import re
import sys
from pathlib import Path
from typing import Any

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[3]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from scripts.ingest.shared import (  # noqa: E402
    CANONICAL_STATES,
    ThrottledHttpClient,
    canonicalize_state,
    normalize_record,
    slugify,
    validate_staged_file,
)
from scripts.ingest.shared.official import EXTRA as OFFICIAL_EXTRA  # noqa: E402

RAW_DIR = ROOT / "data-staging" / "architecture" / "raw"
NORM_DIR = ROOT / "data-staging" / "architecture" / "normalized"
MANUAL_DROP_DIR = ROOT / "data-staging" / "manual-drop" / "architecture"
CHECKPOINT_FILE = RAW_DIR / "checkpoint.json"

ECOA_SOURCES = [
    ("ug_2026", "https://ecoa.in/academic/public/Approved-Institution-UG-2026", "B.Arch"),
    ("pg_2026", "https://ecoa.in/academic/public/Approved-Institution-PG-2026", "M.Arch"),
]

STATE_CODE_PREFIX_TO_STATE = {
    "AN": "Andaman and Nicobar Islands",
    "AP": "Andhra Pradesh",
    "AR": "Arunachal Pradesh",
    "AS": "Assam",
    "BR": "Bihar",
    "CH": "Chandigarh",
    "CG": "Chhattisgarh",
    "DD": "Dadra and Nagar Haveli and Daman and Diu",
    "DL": "Delhi",
    "GA": "Goa",
    "GJ": "Gujarat",
    "HR": "Haryana",
    "HP": "Himachal Pradesh",
    "JK": "Jammu and Kashmir",
    "JH": "Jharkhand",
    "KA": "Karnataka",
    "KL": "Kerala",
    "LA": "Ladakh",
    "LD": "Lakshadweep",
    "MP": "Madhya Pradesh",
    "MH": "Maharashtra",
    "MN": "Manipur",
    "ML": "Meghalaya",
    "MZ": "Mizoram",
    "NL": "Nagaland",
    "OD": "Odisha",
    "OR": "Odisha",
    "PY": "Puducherry",
    "PB": "Punjab",
    "RJ": "Rajasthan",
    "SK": "Sikkim",
    "TN": "Tamil Nadu",
    "TS": "Telangana",
    "TG": "Telangana",
    "TR": "Tripura",
    "UP": "Uttar Pradesh",
    "UK": "Uttarakhand",
    "UA": "Uttarakhand",
    "WB": "West Bengal",
}


def load_checkpoint() -> dict[str, Any]:
    if CHECKPOINT_FILE.exists():
        return json.loads(CHECKPOINT_FILE.read_text(encoding="utf-8"))
    return {"fetched": {}}


def save_checkpoint(cp: dict[str, Any]) -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    CHECKPOINT_FILE.write_text(json.dumps(cp, indent=2), encoding="utf-8")


def extract_ecoa_span_name(td, inst_code: str, fallback_text: str) -> str:
    """Use HTML span structure inside eCOA <td> so generic department labels preserve parent institution name."""
    spans = td.find_all("span", class_="textCss")
    for sp in spans[1:]:
        txt = re.sub(r"\s+", " ", sp.get_text(" ", strip=True)).strip()
        if not txt or re.match(rf"^{re.escape(inst_code)}\b", txt):
            continue
        # Fix concatenated tag boundary like 'ArchitectureMES College'
        pieces = [re.sub(r"\s+", " ", s).strip() for s in sp.stripped_strings if re.sub(r"\s+", " ", s).strip()]
        joined = ", ".join(pieces) if len(pieces) > 1 else txt
        if re.search(r"pin\s*code|Tel:|Email:|Mobile:|Website:", joined, re.I):
            continue
        # Drop trailing district/town fragment if clearly after second comma & long
        return joined
    return fallback_text


def parse_ecoa_cell(raw_text: str, inst_code: str, td=None) -> dict[str, Any]:
    """Extract structured fields from eCOA's 'Name & Address with Inst. Code' cell."""
    text = re.sub(r"\s+", " ", raw_text).strip()

    # Extract contact fields from the tail
    website_m = re.search(r"Website:\s*(https?://\S+|www\.\S+)", text, re.I)
    website = website_m.group(1).rstrip(",;") if website_m else None

    email_m = re.search(r"Email:\s*([A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,})", text, re.I)
    email = email_m.group(1).strip() if email_m else None

    mobile_m = re.search(r"Mobile:\s*([0-9+\-\s]{7,15})", text, re.I)
    tel_m = re.search(r"Tel:\s*([0-9+\-\s/]{6,20})", text, re.I)
    phone = None
    if mobile_m and re.search(r"\d{7,}", mobile_m.group(1)):
        phone = mobile_m.group(1).strip()
    elif tel_m and re.search(r"\d{6,}", tel_m.group(1)):
        phone = tel_m.group(1).strip()

    pin_m = re.search(r"Pin\s*code\s*[-:]?\s*(\d{6})", text, re.I)
    pincode = pin_m.group(1) if pin_m else None

    # Truncate before Tel:/Fax:/Email:/Mobile:/Website: to isolate name + address
    addr_part = re.split(r"\b(?:Tel|Fax|Email|Mobile|Website)\s*:", text, maxsplit=1, flags=re.I)[0].strip()

    # Detect state from addr_part
    state = None
    for st in CANONICAL_STATES:
        if re.search(rf"(?:,|\s){re.escape(st)}\s*$", addr_part, re.I):
            state = st
            break
    if not state and inst_code[:2].upper() in STATE_CODE_PREFIX_TO_STATE:
        state = STATE_CODE_PREFIX_TO_STATE[inst_code[:2].upper()]

    # Extract city (segment right before Pin code-)
    city = None
    if pin_m:
        before_pin = addr_part[: pin_m.start()].rstrip(" ,-")
        parts = [p.strip() for p in before_pin.split(",") if p.strip()]
        if parts:
            city = parts[-1]

    # Extract institution name: strip leading inst_code and head-of-department title
    name_part = re.sub(rf"^{re.escape(inst_code)}\s*", "", addr_part).strip()
    title_split = re.split(
        r"\b(?:Head\s+Of\s+Department|HOD|Director|Principal|Dean|Incharge|Co-ordinator|Coordinator)\b",
        name_part,
        maxsplit=1,
        flags=re.I,
    )
    if len(title_split) == 2 and len(title_split[1].strip()) > 5:
        inst_and_addr = title_split[1].strip(" ,.-")
    else:
        inst_and_addr = name_part

    fallback_name = inst_and_addr.split(",")[0].strip()
    if len(fallback_name) < 4 and "," in inst_and_addr:
        fallback_name = ", ".join(inst_and_addr.split(",")[:2]).strip()

    inst_name = extract_ecoa_span_name(td, inst_code, fallback_name) if td is not None else fallback_name

    return {
        "name": inst_name,
        "city": city,
        "state": state,
        "pincode": pincode,
        "phone": phone,
        "email": email,
        "website": website,
        "address": addr_part,
    }


def parse_ecoa_html(html: str, default_level: str, source_url: str) -> list[dict[str, Any]]:
    soup = BeautifulSoup(html, "html.parser")
    records: list[dict[str, Any]] = []
    for tr in soup.find_all("tr"):
        tds = tr.find_all("td")
        if len(tds) < 6:
            continue
        cell1 = tds[1].get_text(" ", strip=True)
        code_m = re.match(r"^([A-Z]{2}\d{2,4})\b", cell1.strip())
        if not code_m:
            continue
        inst_code = code_m.group(1).upper()
        parsed = parse_ecoa_cell(cell1, inst_code, tds[1])
        university = re.sub(r"\s+", " ", tds[2].get_text(" ", strip=True)).strip()
        course = re.sub(r"\s+", " ", tds[3].get_text(" ", strip=True)).strip() or default_level
        year_str = re.sub(r"\s+", " ", tds[4].get_text(" ", strip=True)).strip()
        intake_str = re.sub(r"\s+", " ", tds[5].get_text(" ", strip=True)).strip()
        is_closing = "closure" in intake_str.lower() or "no admission" in intake_str.lower()
        intake_m = None if is_closing else re.match(r"^(\d+)\b", intake_str)
        intake = int(intake_m.group(1)) if intake_m and int(intake_m.group(1)) > 0 else None

        records.append(
            {
                "inst_code": inst_code,
                "name": parsed["name"],
                "state": parsed["state"],
                "city": parsed["city"],
                "pincode": parsed["pincode"],
                "phone": parsed["phone"],
                "email": parsed["email"],
                "website": parsed["website"],
                "address": parsed["address"],
                "affiliation": university or None,
                "establishedYear": year_str or None,
                "coursesOffered": [course],
                "course": course,
                "discipline": "Architecture",
                "totalApprovedSeats": intake,
                "seatCountVerified": bool(intake),
                "seatSourceUrl": source_url if intake else None,
                "seatAcademicYear": "2026-27" if intake else None,
                "source": f"coa-ecoa-2026-{default_level.lower().replace('.', '')}",
                "sourceUrl": source_url,
            }
        )
    return records


def load_manual_drop() -> list[dict[str, Any]]:
    if not MANUAL_DROP_DIR.exists():
        return []
    out: list[dict[str, Any]] = []
    for p in sorted(MANUAL_DROP_DIR.iterdir()):
        if p.suffix.lower() == ".json":
            data = json.loads(p.read_text(encoding="utf-8"))
            if isinstance(data, list):
                out.extend(data)
        elif p.suffix.lower() == ".csv":
            with p.open("r", encoding="utf-8", newline="") as f:
                for row in csv.DictReader(f):
                    out.append(dict(row))
    return out


def main() -> int:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    NORM_DIR.mkdir(parents=True, exist_ok=True)
    cp = load_checkpoint()
    client = ThrottledHttpClient()

    merged: dict[str, dict[str, Any]] = {}

    for key, url, level in ECOA_SOURCES:
        raw_path = RAW_DIR / f"{key}.html"
        if cp["fetched"].get(key) and raw_path.exists():
            html = raw_path.read_text(encoding="utf-8", errors="ignore")
        else:
            resp = client.get(url)
            html = resp.decode("utf-8", errors="ignore")
            raw_path.write_text(html, encoding="utf-8")
            cp["fetched"][key] = True
            save_checkpoint(cp)

        rows = parse_ecoa_html(html, level, url)
        for r in rows:
            code = r["inst_code"]
            if code in merged:
                for c in r["coursesOffered"]:
                    if c not in merged[code]["coursesOffered"]:
                        merged[code]["coursesOffered"].append(c)
                if not merged[code].get("website") and r.get("website"):
                    merged[code]["website"] = r["website"]
                if not merged[code].get("email") and r.get("email"):
                    merged[code]["email"] = r["email"]
                if not merged[code].get("affiliation") and r.get("affiliation"):
                    merged[code]["affiliation"] = r["affiliation"]
                if r.get("totalApprovedSeats") and merged[code].get("totalApprovedSeats") is None:
                    merged[code]["totalApprovedSeats"] = r["totalApprovedSeats"]
                    merged[code]["seatCountVerified"] = r.get("seatCountVerified", False)
                    merged[code]["seatSourceUrl"] = r.get("seatSourceUrl")
                    merged[code]["seatAcademicYear"] = r.get("seatAcademicYear")
            else:
                merged[code] = r

    # Merge any manual-drop records
    for mr in load_manual_drop():
        code = str(mr.get("inst_code") or mr.get("name") or "").strip()
        if code and code not in merged:
            merged[code] = mr

    from datetime import datetime, timezone
    fetched_at = datetime.now(timezone.utc).isoformat()
    by_state: dict[str, list[dict[str, Any]]] = {st: [] for st in CANONICAL_STATES}
    for seq, rec in enumerate(merged.values(), start=1):
        res = canonicalize_state(rec.get("state") or "")
        st = res[0] if res else None
        if not st or st not in by_state:
            continue
        norm = normalize_record(
            {
                "name": rec.get("name"),
                "state": res[1],
                "city": rec.get("city"),
                "pincode": rec.get("pincode"),
                "phone": rec.get("phone"),
                "email": rec.get("email"),
                "website": rec.get("website"),
                "affiliation": rec.get("affiliation"),
                "establishedYear": rec.get("establishedYear"),
                "coursesOffered": rec.get("coursesOffered", []),
            },
            category="architecture",
            state_raw=rec.get("state") or res[1],
            seq=seq,
            source=rec.get("source", "coa-ecoa-2026"),
            source_url=rec.get("sourceUrl") or "https://ecoa.in/academic/public/Approved-Institution-UG-2026",
            fetched_at=fetched_at,
        )
        for k in ("course", "discipline", "totalApprovedSeats", "seatCountVerified", "seatSourceUrl", "seatAcademicYear", "address"):
            if k in rec and rec[k] is not None:
                norm[k] = rec[k]
        if rec.get("inst_code"):
            norm["officialRecordId"] = rec["inst_code"]
        norm["officialEvidence"] = True
        norm["enrichOnly"] = True
        by_state[st].append(norm)

    total = 0
    invalid_files = 0
    for st in CANONICAL_STATES:
        slug = slugify(st)
        out_path = NORM_DIR / f"{slug}.json"
        nirf_existing = []
        if out_path.exists():
            prev_raw = json.loads(out_path.read_text(encoding="utf-8"))
            prev_list = prev_raw if isinstance(prev_raw, list) else prev_raw.get("items", [])
            nirf_existing = [r for r in prev_list if str(r.get("source", "")).startswith("NIRF")]
        records = by_state[st] + nirf_existing
        out_path.write_text(json.dumps(records, indent=2, ensure_ascii=False), encoding="utf-8")
        count_recs, errs = validate_staged_file(out_path)
        if errs:
            invalid_files += 1
            print(f"[INVALID] {out_path.name}: {errs[:3]}")
        total += count_recs

    print(f"Done. Total normalized architecture institutions: {total} across {len(CANONICAL_STATES)} states/UTs. Invalid files: {invalid_files}")
    return 1 if invalid_files else 0


if __name__ == "__main__":
    raise SystemExit(main())
