#!/usr/bin/env python3
"""
Targeted Official Non-Karnataka Completeness Extractor:
1. NIRF 2025 official ranking & band HTML pages (Engineering, Management/MBA, Law,
   Architecture, Agriculture, Medical, Dental, Pharmacy) -> saves raw HTMLs + parses
   verified NIRF ranks/bands, cities, states, and official NIRF DCS PDF links.
2. UGC 2(f)/12(B) recognized colleges directory already downloaded locally
   (data-staging/arts-science-commerce/raw/ugc_colleges.html) -> extracts
   verified pincode, district, affiliating university, establishedYear, and
   management type for matching existing non-Karnataka records.
"""
from __future__ import annotations

import json
import re
import sys
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from scripts.ingest.shared import (  # noqa: E402
    CANONICAL_STATES,
    canonicalize_state,
    normalize_name,
    normalize_pincode,
    normalize_type,
    normalize_year,
)
from scripts.ingest.shared.official import normalize_official  # noqa: E402

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
}

NIRF_SOURCES = [
    ("engineering", "https://www.nirfindia.org/Rankings/2025/EngineeringRanking.html", None),
    ("engineering", "https://www.nirfindia.org/Rankings/2025/EngineeringRanking150.html", "101-150"),
    ("engineering", "https://www.nirfindia.org/Rankings/2025/EngineeringRanking200.html", "151-200"),
    ("engineering", "https://www.nirfindia.org/Rankings/2025/EngineeringRanking300.html", "201-300"),
    ("mba", "https://www.nirfindia.org/Rankings/2025/ManagementRanking.html", None),
    ("mba", "https://www.nirfindia.org/Rankings/2025/ManagementRanking150.html", "101-125"),
    ("law", "https://www.nirfindia.org/Rankings/2025/LawRanking.html", None),
    ("architecture", "https://www.nirfindia.org/Rankings/2025/ArchitectureRanking.html", None),
    ("agriculture-veterinary", "https://www.nirfindia.org/Rankings/2025/AgricultureRanking.html", None),
    ("medical", "https://www.nirfindia.org/Rankings/2025/MedicalRanking.html", None),
    ("medical", "https://www.nirfindia.org/Rankings/2025/DentalRanking.html", None),
    ("medical", "https://www.nirfindia.org/Rankings/2025/PharmacyRanking.html", None),
    ("medical", "https://www.nirfindia.org/Rankings/2025/PharmacyRanking150.html", "101-125"),
]


def fetch_cached_or_live(raw_path: Path, url: str) -> Optional[str]:
    if raw_path.exists() and raw_path.stat().st_size > 1000:
        return raw_path.read_text(encoding="utf-8", errors="ignore")
    raw_path.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers=HEADERS)
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            html = r.read().decode("utf-8", errors="ignore")
            raw_path.write_text(html, encoding="utf-8")
            meta = {"url": url, "fetchedAt": datetime.now(timezone.utc).isoformat(), "status": r.status}
            raw_path.with_suffix(".source.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
            time.sleep(0.6)
            return html
    except Exception as e:
        print(f"WARN: failed {url}: {e}")
        return None


def parse_nirf() -> Dict[str, List[Dict[str, Any]]]:
    by_cat: Dict[str, List[Dict[str, Any]]] = {}
    for cat, url, band in NIRF_SOURCES:
        fname = "nirf-2025-" + url.rsplit("/", 1)[-1]
        raw_path = ROOT / "data-staging" / cat / "raw" / fname
        html = fetch_cached_or_live(raw_path, url)
        if not html:
            continue
        fetched_at = datetime.fromtimestamp(raw_path.stat().st_mtime, timezone.utc).isoformat()
        soup = BeautifulSoup(html, "html.parser")
        tbl = soup.find("table", id="tbl_overall") or soup.find("table")
        if not tbl:
            continue

        # Parse only top-level rows of the outer table (nested tables inside td hold metrics)
        tbody = tbl.find("tbody") or tbl
        for tr in tbody.find_all("tr", recursive=False):
            tds = tr.find_all("td", recursive=False)
            if len(tds) < 4:
                continue
            inst_id = re.sub(r"\s+", " ", tds[0].get_text(" ", strip=True)).strip()
            if not inst_id.startswith("IR-"):
                continue

            # Extract college name before nested metric divs ("More Details")
            td_name = tds[1]
            # Strip nested div/table inside name cell cleanly on copy
            name_parts: List[str] = []
            for child in td_name.children:
                cname = getattr(child, "name", None)
                if cname in ("div", "table"):
                    break
                text = child.get_text(" ", strip=True) if hasattr(child, "get_text") else str(child)
                text = re.sub(r"\s+", " ", text).strip()
                if text and "More Details" not in text:
                    name_parts.append(text)
            inst_name = re.split(r"\bMore Details\b", " ".join(name_parts), maxsplit=1)[0].strip()

            pdf_link = None
            for a in td_name.find_all("a", href=True):
                href = a.get("href", "")
                if ".pdf" in href.lower() and "nirfindia.org" in href.lower():
                    pdf_link = href
                    break

            if band is None and len(tds) >= 6:
                city = re.sub(r"\s+", " ", tds[2].get_text(" ", strip=True)).strip()
                state = re.sub(r"\s+", " ", tds[3].get_text(" ", strip=True)).strip()
                rank_str = re.sub(r"\s+", " ", tds[5].get_text(" ", strip=True)).strip()
                nirf_rank = int(rank_str) if rank_str.isdigit() and int(rank_str) > 0 else None
                nirf_band = None
            else:
                # Band tables: Institute ID, Name, City, State (no numeric rank)
                city = re.sub(r"\s+", " ", tds[2].get_text(" ", strip=True)).strip()
                state = re.sub(r"\s+", " ", tds[3].get_text(" ", strip=True)).strip()
                nirf_rank = None
                nirf_band = band

            if not inst_name or not state:
                continue

            rec: Dict[str, Any] = {
                "name": inst_name,
                "state": state,
                "city": city or None,
                "officialRecordId": inst_id,
                "source": "NIRF 2025 official ranking",
                "sourceUrl": pdf_link or url,
                "fetchedAt": fetched_at,
                "nirfRank2025": nirf_rank,
                "nirfBand2025": nirf_band,
                "enrichOnly": True,
            }
            if cat == "medical":
                if "DentalRanking" in url:
                    rec["discipline"] = "Dental"
                elif "PharmacyRanking" in url:
                    rec["discipline"] = "Pharmacy"
                else:
                    rec["discipline"] = "Medical"
            elif cat == "architecture":
                rec["discipline"] = "Architecture"

            by_cat.setdefault(cat, []).append(rec)
    return by_cat


def parse_ugc_enrichment() -> List[Dict[str, Any]]:
    ugc_path = ROOT / "data-staging" / "arts-science-commerce" / "raw" / "ugc_colleges.html"
    if not ugc_path.exists():
        return []
    fetched_at = datetime.fromtimestamp(ugc_path.stat().st_mtime, timezone.utc).isoformat()
    html = ugc_path.read_text(encoding="utf-8", errors="ignore")
    soup = BeautifulSoup(html, "html.parser")
    tbl = soup.find("table")
    if not tbl:
        return []

    records: List[Dict[str, Any]] = []
    for tr in tbl.find_all("tr"):
        tds = tr.find_all("td")
        if len(tds) < 11:
            continue
        vals = [re.sub(r"\s+", " ", c.get_text(" ", strip=True)).strip() for c in tds]
        sr, name, univ, address, district, state, status, estb, level_upto, govt_type, aided_type = vals[:11]
        if not sr.isdigit() or not name or not state:
            continue
        if not canonicalize_state(state):
            continue

        # Extract valid 6-digit Indian pincode from address (with or without internal space like "401 404")
        clean_addr = re.sub(r"\b([1-9]\d{2})\s+(\d{3})\b", r"\1\2", address)
        pins = re.findall(r"(?<!\d)([1-9]\d{5})(?!\d)", clean_addr)
        pincode = pins[-1] if len(set(pins)) == 1 else None

        # Derive ownership strictly from official UGC Govt/Non-Govt + Aided/Unaided columns
        mgmt = None
        if govt_type.lower() == "government" or aided_type.lower() == "government":
            mgmt = "Government"
        elif aided_type.lower() == "aided":
            mgmt = "Aided"
        elif aided_type.lower() == "unaided" or govt_type.lower() == "non-government":
            mgmt = "Private"

        records.append({
            "name": name,
            "state": state,
            "district": district or None,
            "city": district or None,
            "pincode": pincode,
            "affiliation": univ or None,
            "establishedYear": normalize_year(estb),
            "type": mgmt,
            "officialRecordId": f"ugc-{sr}",
            "address": address[:300],
            "source": "UGC Colleges Directory",
            "sourceUrl": "https://www.ugc.gov.in/colleges",
            "fetchedAt": fetched_at,
            "enrichOnly": True,
        })
    return records


def main() -> int:
    nirf_by_cat = parse_nirf()
    for cat, recs in nirf_by_cat.items():
        # Merge NIRF enrichment cleanly via official normalize_official (skipping any unknown state gracefully)
        valid_recs = [r for r in recs if canonicalize_state(r["state"])]
        if valid_recs:
            normalize_official(cat, valid_recs)

    ugc_recs = parse_ugc_enrichment()
    print(f"Parsed UGC official rows: {len(ugc_recs)}")
    if ugc_recs:
        normalize_official("arts-science-commerce", ugc_recs)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
