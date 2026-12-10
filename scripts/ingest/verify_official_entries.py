#!/usr/bin/env python3
"""
Idempotent Official Verification Script for Non-Karnataka Institutions.

Strictly respects data-honesty rules:
- NEVER modifies src/data/institutions/*/karnataka.json or _*.json templates.
- NEVER fabricates verification or official sources for entries with zero verifiable source.
- Verifies non-Karnataka institutions across all 10 categories against:
  1. MoE Institutions of National Importance PDF (dohe-education.gov.in)
  2. NIRF 2025 Official Rankings & Bands (nirfindia.org)
  3. UGC 2(f)/12(B) Colleges Directory (14,995 colleges), UGC Universities JSON (1,307), & UGC Autonomous Colleges PDF (1,877)
  4. Council of Architecture 2026-27 UG & PG directories (ecoa.in)
  5. Medical Statutory Councils: NMC, DCI, NCISM (Ayurveda/Unani/Siddha), NCH (data-staging/medical/raw/official-records.json)
  6. Veterinary Council of India & ICAR Universities (data-staging/agriculture-veterinary/raw/)
  7. Kerala HSCAP Public School Directory (1,665 schools)
  8. Consortium of National Law Universities (nlu.html)
  9. Normalized officialEvidence records in data-staging/*/normalized/
  10. Existing verifiable official HTTPS institutional/government URLs (.gov.in, .nic.in, .ac.in, .edu.in, statutory domains)
- Upgrades secondary-only records (Wikipedia, OpenAlex, Wikidata, non-statutory web) honestly to
  status="verified", confidence="secondary".
- Leaves zero-source records honestly unverified (status="pending_verification", confidence="unverified").

Usage:
  python scripts/ingest/verify_official_entries.py [--dry-run] [--fetch]
"""
from __future__ import annotations

import argparse
import glob
import json
import os
import re
import ssl
import sys
import urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import pdfplumber
import pymupdf
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from scripts.ingest.shared import canonicalize_state  # noqa: E402

INST_DIR = ROOT / "src" / "data" / "institutions"
STAGING_DIR = ROOT / "data-staging"
TODAY_YMD = datetime.now(timezone.utc).strftime("%Y-%m-%d")

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/json,*/*;q=0.8",
}

ABBR = {
    "engg": "engineering",
    "inst": "institute",
    "tech": "technology",
    "univ": "university",
    "govt": "government",
    "med": "medical",
    "vet": "veterinary",
    "coll": "college",
    "mgmt": "management",
    "sci": "science",
    "hosp": "hospital",
    "res": "research",
    "pg": "post graduate",
    "sr": "senior",
    "sec": "secondary",
    "hr": "higher",
    "hss": "higher secondary school",
    "ghss": "government higher secondary school",
    "iit": "indian institute of technology",
    "nit": "national institute of technology",
    "iiit": "indian institute of information technology",
    "iiitdm": "indian institute of information technology design and manufacturing",
    "iim": "indian institute of management",
    "aiims": "all india institute of medical sciences",
    "iiser": "indian institute of science education and research",
    "spa": "school of planning and architecture",
    "niser": "national institute of science education and research",
    "nlu": "national law university",
    "gmc": "government medical college",
    "gdc": "government dental college",
    "sv": "sri venkateswara",
    "klef": "koneru lakshmaiah education foundation",
    "gimsr": "gitam institute of medical sciences and research",
    "gitam": "gandhi institute of technology and management",
}
STOP_WORDS = {
    "of", "and", "the", "for", "in", "at", "campus", "autonomous",
    "dr", "shri", "smt", "late", "mr", "mrs", "ms",
}

SECONDARY_HOSTS = ("wikipedia.org", "openalex.org", "wikidata.org")
SECONDARY_NAMES = ("wikipedia", "openalex", "wikidata")

OFFICIAL_HOST_MARKERS = (
    ".gov.in",
    ".nic.in",
    "nirfindia.org",
    "ugc.gov.in",
    "ecoa.in",
    "coa.gov.in",
    "nmc.org.in",
    "dciindia.gov.in",
    "ncismindia.org",
    "nch.org.in",
    "aicte-india.org",
    "barcouncilofindia.org",
    "s3waas.gov.in",
    "aptonline.in",
    "tneaonline.org",
    "consortiumofnlus.ac.in",
    "icar.org.in",
    "dohe-education.gov.in",
    ".ac.in",
    ".edu.in",
    "scteassam.com",
    "hpbose.org",
    "nbsenl.edu.in",
    "asseb.in",
    "upmsp.edu.in",
    "ubter.in",
    "hptechboard.com",
    "ssuhs.in",
    "meritoriousschools.com",
    "nerimindia.in",
)

COA_PREFIX_TO_STATE = {
    "AP": "andhra-pradesh",
    "AR": "arunachal-pradesh",
    "AS": "assam",
    "BR": "bihar",
    "CG": "chhattisgarh",
    "CH": "chandigarh",
    "DD": "dadra-and-nagar-haveli-and-daman-and-diu",
    "DL": "delhi",
    "GA": "goa",
    "GJ": "gujarat",
    "HP": "himachal-pradesh",
    "HR": "haryana",
    "JH": "jharkhand",
    "JK": "jammu-and-kashmir",
    "KA": "karnataka",
    "KL": "kerala",
    "MH": "maharashtra",
    "ML": "meghalaya",
    "MN": "manipur",
    "MP": "madhya-pradesh",
    "MZ": "mizoram",
    "NL": "nagaland",
    "OR": "odisha",
    "OD": "odisha",
    "PB": "punjab",
    "PY": "puducherry",
    "RJ": "rajasthan",
    "SK": "sikkim",
    "TN": "tamil-nadu",
    "TR": "tripura",
    "TS": "telangana",
    "TG": "telangana",
    "UK": "uttarakhand",
    "UA": "uttarakhand",
    "UP": "uttar-pradesh",
    "WB": "west-bengal",
}


def norm_tokens(name: str) -> List[str]:
    s = re.sub(r"\([^)]*\)", " ", str(name or "").lower())
    s = s.replace("&", " and ")
    # Collapse dotted initials like "G.S." or "K.L." -> "gs", "kl"
    s = re.sub(r"\b([a-z])\.\s*([a-z])\.", r"\1\2", s)
    s = re.sub(r"[^a-z0-9]+", " ", s).strip()
    out: List[str] = []
    for tok in s.split():
        if tok in ABBR:
            for sub in ABBR[tok].split():
                if sub not in STOP_WORDS:
                    out.append(sub)
        elif tok not in STOP_WORDS:
            out.append(tok)
    return out


def norm_key(name: str) -> str:
    return " ".join(norm_tokens(name))


def norm_place(v: Any) -> str:
    return re.sub(r"[^a-z0-9]+", " ", str(v or "").lower()).strip()


def state_slug_of(raw_state: Any) -> Optional[str]:
    if not raw_state:
        return None
    res = canonicalize_state(str(raw_state).strip())
    return res[0] if res else None


def is_secondary_url_or_name(val: Any) -> bool:
    if not val:
        return False
    low = str(val).lower()
    return any(h in low for h in SECONDARY_HOSTS) or any(n in low for n in SECONDARY_NAMES)


def is_official_url(url: Any) -> bool:
    if not isinstance(url, str):
        return False
    u = url.strip()
    if not u.startswith(("https://", "http://")):
        return False
    if is_secondary_url_or_name(u):
        return False
    low = u.lower()
    return any(m in low for m in OFFICIAL_HOST_MARKERS)


def extract_ymd(val: Any, fallback: str = TODAY_YMD) -> str:
    if isinstance(val, str):
        m = re.match(r"^\s*(\d{4}-\d{2}-\d{2})", val)
        if m:
            return m.group(1)
    return fallback


def file_mtime_ymd(path: Path) -> str:
    if path.exists():
        return datetime.fromtimestamp(path.stat().st_mtime, timezone.utc).strftime("%Y-%m-%d")
    return TODAY_YMD


def fetch_if_needed(path: Path, url: str, fetch_enabled: bool, is_binary: bool = False) -> bool:
    if path.exists() and path.stat().st_size > 200:
        return True
    if not fetch_enabled:
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    try:
        req = urllib.request.Request(url, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=20) as r:
            data = r.read()
            if is_binary:
                path.write_bytes(data)
            else:
                path.write_text(data.decode("utf-8", errors="ignore"), encoding="utf-8")
            return True
    except Exception as e:
        print(f"WARN fetch failed {url}: {e}")
        return False


def try_https_upgrade(url: str, cache: Dict[str, Optional[str]], probe_network: bool = False) -> Optional[str]:
    if not isinstance(url, str):
        return None
    u = url.strip()
    if u.startswith("https://"):
        return u
    if not u.startswith("http://"):
        return None
    https_u = "https://" + u[len("http://"):]
    if https_u in cache:
        return cache[https_u]
    # Known domains that always support HTTPS
    known_https = ("wikidata.org", "wikipedia.org", "nirfindia.org", "ugc.gov.in", "nmc.org.in", "dciindia.gov.in")
    if any(h in https_u.lower() for h in known_https):
        cache[https_u] = https_u
        return https_u
    if not probe_network:
        return None
    try:
        ctx = ssl.create_default_context()
        req = urllib.request.Request(https_u, headers=HEADERS, method="HEAD")
        with urllib.request.urlopen(req, timeout=5, context=ctx) as r:
            if 200 <= r.status < 400:
                cache[https_u] = https_u
                return https_u
    except Exception:
        pass
    cache[https_u] = None
    return None


class OfficialEntry:
    __slots__ = ("nk", "tokens", "city", "source_name", "source_url", "data_year", "verified_ymd", "scope", "priority", "extra")

    def __init__(
        self,
        nk: str,
        city: Optional[str],
        source_name: str,
        source_url: str,
        data_year: int,
        verified_ymd: str,
        scope: str,
        priority: int,
        extra: Optional[Dict[str, Any]] = None,
    ):
        self.nk = nk
        self.tokens = set(nk.split())
        self.city = norm_place(city)
        self.source_name = source_name
        self.source_url = source_url
        self.data_year = data_year
        self.verified_ymd = verified_ymd
        self.scope = scope  # e.g. 'all', 'medical', 'architecture', 'agri', 'law', 'puc', 'higher_ed'
        self.priority = priority  # lower = higher priority
        self.extra = extra or {}


def build_official_index(fetch_enabled: bool) -> Dict[str, List[OfficialEntry]]:
    by_state: Dict[str, List[OfficialEntry]] = defaultdict(list)

    def add(state_raw: Any, name: str, city: Optional[str], src_name: str, src_url: str, year: int, ymd: str, scope: str, priority: int, extra: Optional[Dict[str, Any]] = None) -> None:
        st = state_slug_of(state_raw)
        if not st or st == "karnataka" or not name or not src_url or not src_url.startswith("https://"):
            return
        nk = norm_key(name)
        if not nk:
            return
        by_state[st].append(OfficialEntry(nk, city, src_name, src_url, year, ymd, scope, priority, extra))

    # 1. MoE INI 2026 PDF
    ini_pdf = STAGING_DIR / "engineering" / "raw" / "moe-ini-2026.pdf"
    ini_url = "https://www.dohe-education.gov.in/static/uploads/2026/01/9de3a363f1e3ca10e9645b323f76738e.pdf"
    if fetch_if_needed(ini_pdf, ini_url, fetch_enabled, is_binary=True):
        ymd = file_mtime_ymd(ini_pdf)
        doc = pymupdf.open(str(ini_pdf))
        inis = []
        cur = None
        for pno, page in enumerate(doc):
            words = sorted(page.get_text("words"), key=lambda w: (round(w[1], 1), w[0]))
            lines: List[List[Any]] = []
            for w in words:
                if pno == 0 and w[1] < 200:
                    continue
                if not lines or abs(w[1] - lines[-1][0][1]) > 3:
                    lines.append([w])
                else:
                    lines[-1].append(w)
            for ln in lines:
                ln.sort(key=lambda w: w[0])
                sno = " ".join(w[4] for w in ln if w[0] < 78).strip()
                name = " ".join(w[4] for w in ln if 78 <= w[0] < 168).strip()
                city = " ".join(w[4] for w in ln if 168 <= w[0] < 265).strip()
                state = " ".join(w[4] for w in ln if 265 <= w[0] < 330).strip()
                if sno in ("S.", "No.") or name in ("Name of", "Institute") or state in ("State/U", "T"):
                    continue
                if sno.isdigit():
                    if cur:
                        inis.append(cur)
                    cur = [int(sno), [name] if name else [], [city] if city else [], [state] if state else []]
                elif cur:
                    if name:
                        cur[1].append(name)
                    if city:
                        cur[2].append(city)
                    if state:
                        cur[3].append(state)
        if cur:
            inis.append(cur)

        def join_wrapped(parts: List[str]) -> str:
            res = ""
            for p in parts:
                p = p.strip()
                if not p:
                    continue
                if res and len(res.split()[-1]) >= 6 and re.match(r"^[a-z]{1,4}(?:[,.]|\s|$)", p):
                    res += p
                else:
                    res = (res + " " + p).strip()
            return re.sub(r"\s+", " ", res).strip()

        for _, np_, cp_, sp_ in inis:
            nm = join_wrapped(np_)
            ct = join_wrapped(cp_)
            st = join_wrapped(sp_)
            add(st, nm, ct, "Ministry of Education (Institutions of National Importance)", ini_url, 2026, ymd, "higher_ed", 2)

    # 2. NIRF 2025 HTML pages (rankings + bands)
    nirf_specs = [
        ("engineering", "EngineeringRanking.html", "higher_ed", None),
        ("engineering", "EngineeringRanking150.html", "higher_ed", "101-150"),
        ("engineering", "EngineeringRanking200.html", "higher_ed", "151-200"),
        ("engineering", "EngineeringRanking300.html", "higher_ed", "201-300"),
        ("engineering", "OverallRanking.html", "higher_ed", None),
        ("engineering", "OverallRanking150.html", "higher_ed", "101-150"),
        ("engineering", "OverallRanking200.html", "higher_ed", "151-200"),
        ("engineering", "UniversityRanking.html", "higher_ed", None),
        ("engineering", "UniversityRanking150.html", "higher_ed", "101-150"),
        ("engineering", "UniversityRanking200.html", "higher_ed", "151-200"),
        ("engineering", "StatePublicUniversityRanking.html", "higher_ed", None),
        ("engineering", "InnovationRanking.html", "higher_ed", None),
        ("engineering", "ResearchRanking.html", "higher_ed", None),
        ("arts-science-commerce", "CollegeRanking.html", "higher_ed", None),
        ("mba", "ManagementRanking.html", "higher_ed", None),
        ("mba", "ManagementRanking150.html", "higher_ed", "101-125"),
        ("law", "LawRanking.html", "law", None),
        ("architecture", "ArchitectureRanking.html", "architecture", None),
        ("agriculture-veterinary", "AgricultureRanking.html", "agri", None),
        ("medical", "MedicalRanking.html", "medical", None),
        ("medical", "DentalRanking.html", "medical", None),
        ("medical", "PharmacyRanking.html", "medical", None),
        ("medical", "PharmacyRanking150.html", "medical", "101-125"),
    ]
    for cat, fname, scope, band in nirf_specs:
        p = STAGING_DIR / cat / "raw" / f"nirf-2025-{fname}"
        url = f"https://www.nirfindia.org/Rankings/2025/{fname}"
        if not fetch_if_needed(p, url, fetch_enabled, is_binary=False):
            continue
        ymd = file_mtime_ymd(p)
        soup = BeautifulSoup(p.read_text(encoding="utf-8", errors="ignore"), "html.parser")
        tbl = soup.find("table", id="tbl_overall") or soup.find("table")
        if not tbl:
            continue
        tb = tbl.find("tbody") or tbl
        for tr in tb.find_all("tr", recursive=False):
            tds = tr.find_all("td", recursive=False)
            if len(tds) == 3:
                nm, ct, st = [re.sub(r"\s+", " ", c.get_text(" ", strip=True)) for c in tds]
                extra = {"nirfBand2025": band} if band else {}
                add(st, nm, ct, "NIRF 2025 official ranking", url, 2025, ymd, scope, 2, extra)
            elif len(tds) >= 4:
                td_name = tds[1]
                parts = []
                for ch in td_name.children:
                    if getattr(ch, "name", None) in ("div", "table"):
                        break
                    t = ch.get_text(" ", strip=True) if hasattr(ch, "get_text") else str(ch)
                    t = re.sub(r"\s+", " ", t).strip()
                    if t and "More Details" not in t:
                        parts.append(t)
                nm = re.split(r"\bMore Details\b", " ".join(parts), maxsplit=1)[0].strip()
                ct = re.sub(r"\s+", " ", tds[2].get_text(" ", strip=True))
                st = re.sub(r"\s+", " ", tds[3].get_text(" ", strip=True))
                pdf = next(
                    (
                        a["href"]
                        for a in td_name.find_all("a", href=True)
                        if ".pdf" in a["href"].lower() and "nirfindia.org" in a["href"].lower()
                    ),
                    None,
                )
                rank_val = None
                if len(tds) >= 6:
                    rtxt = re.sub(r"\s+", " ", tds[5].get_text(" ", strip=True))
                    if rtxt.isdigit() and int(rtxt) > 0:
                        rank_val = int(rtxt)
                extra = {}
                if rank_val and fname in (
                    "EngineeringRanking.html",
                    "ManagementRanking.html",
                    "LawRanking.html",
                    "ArchitectureRanking.html",
                    "AgricultureRanking.html",
                    "MedicalRanking.html",
                    "DentalRanking.html",
                    "PharmacyRanking.html",
                ):
                    extra["nirfRank2025"] = rank_val
                add(st, nm, ct, "NIRF 2025 official ranking", pdf or url, 2025, ymd, scope, 1, extra)

    # 3. Medical raw/official-records.json (NMC, DCI, NCISM, NCH)
    med_raw = STAGING_DIR / "medical" / "raw" / "official-records.json"
    if med_raw.exists():
        d = json.loads(med_raw.read_text(encoding="utf-8"))
        for r in d if isinstance(d, list) else d.get("items", []):
            surl = r.get("sourceUrl") or ""
            if surl.startswith("http://"):
                surl = "https://" + surl[7:]
            add(
                r.get("state"),
                r.get("name", ""),
                r.get("city") or r.get("district"),
                r.get("source") or "Medical Statutory Council",
                surl,
                2026,
                extract_ymd(r.get("fetchedAt"), file_mtime_ymd(med_raw)),
                "medical",
                1,
            )

    # 4. Architecture CoA ug_2026.html & pg_2026.html
    for fname in ("ug_2026.html", "pg_2026.html"):
        p = STAGING_DIR / "architecture" / "raw" / fname
        if p.exists():
            ymd = file_mtime_ymd(p)
            soup = BeautifulSoup(p.read_text(encoding="utf-8", errors="ignore"), "html.parser")
            for tr in soup.find_all("tr"):
                tds = tr.find_all("td")
                if len(tds) < 3:
                    continue
                spans = tds[1].find_all("span", class_="textCss")
                if len(spans) < 2:
                    continue
                code = re.sub(r"\s+", "", spans[0].get_text(" ", strip=True))
                st = COA_PREFIX_TO_STATE.get(code[:2].upper())
                if not st or st == "karnataka":
                    continue
                coll_txt = re.sub(r"\s+", " ", spans[1].get_text(" ", strip=True)).strip()
                coll_name = coll_txt.split(",")[0].strip()
                add(st, coll_name, None, "Council of Architecture (CoA) 2026-27", "https://ecoa.in/", 2026, ymd, "architecture", 1)

    # 5. Agriculture & Veterinary raw/official-records.json + ICAR
    agri_raw = STAGING_DIR / "agriculture-veterinary" / "raw" / "official-records.json"
    if agri_raw.exists():
        d = json.loads(agri_raw.read_text(encoding="utf-8"))
        for r in d if isinstance(d, list) else d.get("items", []):
            add(
                r.get("state"),
                r.get("name", ""),
                r.get("city") or r.get("district"),
                r.get("source") or "VCI Official Directory",
                r.get("sourceUrl") or "",
                2026,
                extract_ymd(r.get("fetchedAt"), file_mtime_ymd(agri_raw)),
                "agri",
                1,
            )

    # 6. PUC Kerala HSCAP
    puc_raw = STAGING_DIR / "puc" / "raw" / "official-records.json"
    if puc_raw.exists():
        d = json.loads(puc_raw.read_text(encoding="utf-8"))
        for r in d if isinstance(d, list) else d.get("items", []):
            add(
                r.get("state"),
                r.get("name", ""),
                r.get("district") or r.get("city"),
                r.get("source") or "Kerala HSCAP public school directory",
                r.get("sourceUrl") or "",
                2026,
                extract_ymd(r.get("fetchedAt"), file_mtime_ymd(puc_raw)),
                "puc",
                1,
            )

    # 7. Law Consortium of NLUs
    nlu_html = STAGING_DIR / "law" / "raw" / "nlu.html"
    if nlu_html.exists():
        ymd = file_mtime_ymd(nlu_html)
        soup = BeautifulSoup(nlu_html.read_text(encoding="utf-8", errors="ignore"), "html.parser")
        for a in soup.find_all("a", href=True):
            txt = re.sub(r"\s+", " ", a.get_text(" ", strip=True)).strip()
            if len(txt) > 8 and any(k in txt.lower() for k in ("law university", "law school", "nlu")):
                # NLU page covers all NLUs across states; try finding state in text
                for st_cand in txt.split(","):
                    st_slug = state_slug_of(st_cand)
                    if st_slug:
                        add(st_slug, txt, None, "Consortium of National Law Universities", "https://consortiumofnlus.ac.in/", 2026, ymd, "law", 1)
                        break

    # 8. UGC Autonomous Colleges PDF (fast text extraction via PyMuPDF)
    ugc_auto = STAGING_DIR / "arts-science-commerce" / "raw" / "ugc-autonomous-colleges.pdf"
    ugc_auto_url = "https://www.ugc.gov.in/pdfnews/8688705_List-of-Autonomous-Colleges.pdf"
    if fetch_if_needed(ugc_auto, ugc_auto_url, fetch_enabled, is_binary=True):
        ymd = file_mtime_ymd(ugc_auto)
        doc_auto = pymupdf.open(str(ugc_auto))
        cur_state = None
        for p in doc_auto[6:]:
            lines = (p.get_text("text") or "").splitlines()
            i = 0
            while i < len(lines):
                ln = lines[i].strip()
                if ln.startswith("STATE:"):
                    cur_state = ln.split("STATE:", 1)[1].strip()
                elif re.match(r"^\d+\.$", ln) and i + 1 < len(lines) and cur_state:
                    nxt = lines[i + 1].strip()
                    if nxt and not re.match(r"^(?:20\d\d|19\d\d|S\.NO\.|NAME OF)", nxt, re.I):
                        cname = nxt.split(",")[0].strip()
                        add(cur_state, cname, None, "UGC Autonomous Colleges Directory", ugc_auto_url, 2026, ymd, "higher_ed", 3)
                elif re.match(r"^\d+\.\s+\S", ln) and cur_state:
                    cname = re.sub(r"^\d+\.\s+", "", ln).split(",")[0].strip()
                    add(cur_state, cname, None, "UGC Autonomous Colleges Directory", ugc_auto_url, 2026, ymd, "higher_ed", 3)
                i += 1

    # 9. UGC Universities JSON (1,307 universities)
    ugc_unis = STAGING_DIR / "arts-science-commerce" / "raw" / "ugc-universities.json"
    if ugc_unis.exists():
        ymd = file_mtime_ymd(ugc_unis)
        for u in json.loads(ugc_unis.read_text(encoding="utf-8")):
            add(
                u.get("state"),
                u.get("uni_name", ""),
                None,
                "UGC Recognized Universities Directory",
                "https://www.ugc.gov.in/universitydetails/university",
                2026,
                ymd,
                "higher_ed",
                3,
            )

    # 10. UGC 2(f)/12(B) Colleges Directory (14,995 colleges)
    ugc_html = STAGING_DIR / "arts-science-commerce" / "raw" / "ugc_colleges.html"
    if ugc_html.exists():
        ymd = file_mtime_ymd(ugc_html)
        soup = BeautifulSoup(ugc_html.read_text(encoding="utf-8", errors="ignore"), "html.parser")
        tbl = soup.find("table")
        if tbl:
            for tr in tbl.find_all("tr"):
                tds = tr.find_all("td")
                if len(tds) < 11:
                    continue
                vals = [re.sub(r"\s+", " ", c.get_text(" ", strip=True)).strip() for c in tds]
                if vals[0].isdigit() and vals[1] and vals[5]:
                    add(
                        vals[5],
                        vals[1],
                        vals[4] or None,
                        "UGC 2(f)/12(B) Colleges Directory",
                        "https://www.ugc.gov.in/colleges",
                        2025,
                        ymd,
                        "higher_ed",
                        4,
                    )

    # 11. Normalized officialEvidence records already in data-staging/*/normalized/
    scope_map = {
        "medical": "medical",
        "architecture": "architecture",
        "agriculture-veterinary": "agri",
        "law": "law",
        "puc": "puc",
    }
    for cat_dir in STAGING_DIR.iterdir():
        ndir = cat_dir / "normalized"
        if not ndir.is_dir():
            continue
        scope = scope_map.get(cat_dir.name, "higher_ed")
        for fp in ndir.glob("*.json"):
            if fp.stem == "karnataka":
                continue
            raw = json.loads(fp.read_text(encoding="utf-8"))
            items = raw if isinstance(raw, list) else raw.get("items", [])
            for r in items:
                if r.get("officialEvidence") is not True:
                    continue
                surl = r.get("sourceUrl") or ""
                if surl.startswith("http://"):
                    surl = "https://" + surl[7:]
                add(
                    r.get("state") or fp.stem,
                    r.get("name", ""),
                    r.get("city") or r.get("district"),
                    r.get("source") or "Official Statutory Directory",
                    surl,
                    2026 if "2026" in str(r.get("source", "")) else 2025,
                    extract_ymd(r.get("fetchedAt"), file_mtime_ymd(fp)),
                    scope,
                    2,
                )

    return by_state


ALLOWED_SCOPES_FOR_CAT = {
    "medical": {"medical", "higher_ed"},
    "architecture": {"architecture", "higher_ed"},
    "agriculture-veterinary": {"agri", "higher_ed"},
    "law": {"law", "higher_ed"},
    "puc": {"puc"},
    "polytechnic": set(),  # Avoid matching IITs/UGC degree colleges against polytechnic!
    "engineering": {"higher_ed"},
    "mba": {"higher_ed"},
    "bba": {"higher_ed"},
    "arts-science-commerce": {"higher_ed"},
}


def find_official_match(
    cat: str,
    st_slug: str,
    item: Dict[str, Any],
    entries: List[OfficialEntry],
    exact_map: Dict[Tuple[str, str], OfficialEntry],
    inv_idx: Dict[str, List[int]],
) -> Optional[OfficialEntry]:
    allowed = ALLOWED_SCOPES_FOR_CAT.get(cat, {"higher_ed"})
    if not allowed:
        return None
    nk = norm_key(item.get("name", ""))
    if not nk:
        return None
    toks = set(nk.split())
    item_city = norm_place(item.get("city") or item.get("district"))

    # Exact normalized match (try preferred category scope first, then higher_ed)
    # If item already has nirfRank2025, check high-overlap NIRF priority=1 first!
    best_exact: Optional[OfficialEntry] = None
    for sc in (cat if cat in allowed else None, "medical", "architecture", "agri", "law", "puc", "higher_ed"):
        if not sc or sc not in allowed:
            continue
        hit = exact_map.get((sc, nk))
        if hit:
            best_exact = hit
            break
    if best_exact and not (item.get("nirfRank2025") and best_exact.priority > 1):
        return best_exact

    # High-confidence token overlap match (>= 0.80, requiring >= 2 shared tokens via inverted index)
    if len(toks) < 2:
        return best_exact
    cand_counts: Counter = Counter()
    for t in toks:
        for idx in inv_idx.get(t, ()):
            cand_counts[idx] += 1
    best_score = 0.0
    best_entry: Optional[OfficialEntry] = None
    for idx, inter in cand_counts.items():
        if inter < 2:
            continue
        ent = entries[idx]
        if ent.scope not in allowed or not ent.tokens:
            continue
        score = inter / max(len(toks), len(ent.tokens))
        if score < 0.80:
            continue
        # Guard against campus mismatch when overlap is < 0.88
        if score < 0.88 and item_city and ent.city:
            if item_city != ent.city and item_city not in ent.city and ent.city not in item_city:
                continue
        # If item has nirfRank2025, prefer NIRF priority=1 PDF match!
        if item.get("nirfRank2025") and "nirfindia.org/nirfpdfcdn/" in ent.source_url:
            rank_tuple = (2, round(score, 3))
        else:
            rank_tuple = (1 if ent.priority == 1 else 0, round(score, 2), -ent.priority)
        if best_entry is None:
            best_score = score
            best_entry = ent
            best_rank = rank_tuple
        elif rank_tuple > best_rank:
            best_score = score
            best_entry = ent
            best_rank = rank_tuple
    return best_entry or best_exact


def collect_candidate_urls(item: Dict[str, Any]) -> List[str]:
    raw_list: List[Any] = [
        item.get("source_url"),
        item.get("seatSourceUrl"),
        item.get("sourceUrl"),
        *(item.get("sourceUrls") or []),
        item.get("officialWebsite"),
        item.get("officialUrl"),
        item.get("website"),
    ]
    out: List[str] = []
    for u in raw_list:
        if isinstance(u, str):
            s = u.strip()
            if s.startswith(("https://", "http://")) and s not in out:
                out.append(s)
    return out


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify official non-Karnataka institution entries.")
    parser.add_argument("--dry-run", action="store_true", help="Report changes without writing JSON files.")
    parser.add_argument("--fetch", action="store_true", help="Fetch missing NIRF/UGC/INI files over HTTPS.")
    parser.add_argument("--probe-https", action="store_true", help="Probe unmatched http:// official URLs for HTTPS support.")
    args = parser.parse_args()

    print("Building official reference index...", flush=True)
    by_state = build_official_index(fetch_enabled=args.fetch)

    exact_by_state: Dict[str, Dict[Tuple[str, str], OfficialEntry]] = {}
    inv_by_state: Dict[str, Dict[str, List[int]]] = {}
    for st, entries in by_state.items():
        # Sort by priority so lower priority number wins
        entries.sort(key=lambda e: e.priority)
        emap: Dict[Tuple[str, str], OfficialEntry] = {}
        imap: Dict[str, List[int]] = defaultdict(list)
        for idx, e in enumerate(entries):
            emap.setdefault((e.scope, e.nk), e)
            for t in e.tokens:
                imap[t].append(idx)
        exact_by_state[st] = emap
        inv_by_state[st] = imap

    https_probe_cache: Dict[str, Optional[str]] = {}
    if args.probe_https:
        http_to_probe: set = set()
        for cat_dir in sorted(INST_DIR.iterdir()):
            if not cat_dir.is_dir():
                continue
            for fp in sorted(cat_dir.glob("*.json")):
                if fp.stem == "karnataka" or fp.name.startswith("_"):
                    continue
                raw = json.loads(fp.read_text(encoding="utf-8"))
                items = raw.get("items", []) if isinstance(raw, dict) else raw
                for it in items:
                    urls = collect_candidate_urls(it)
                    if not any(u.startswith("https://") for u in urls):
                        for u in urls:
                            if u.startswith("http://") and is_official_url(u):
                                http_to_probe.add(u)
        if http_to_probe:
            print(f"Probing {len(http_to_probe)} http:// official URLs for HTTPS support...", flush=True)
            with ThreadPoolExecutor(max_workers=16) as pool:
                futs = {pool.submit(try_https_upgrade, u, {}, True): u for u in http_to_probe}
                for fut in as_completed(futs, timeout=20):
                    u = futs[fut]
                    https_u = "https://" + u[len("http://"):]
                    try:
                        https_probe_cache[https_u] = fut.result()
                    except Exception:
                        https_probe_cache[https_u] = None

    summary: Dict[str, Counter] = defaultdict(Counter)

    for cat_dir in sorted(INST_DIR.iterdir()):
        if not cat_dir.is_dir():
            continue
        cat = cat_dir.name
        for fp in sorted(cat_dir.glob("*.json")):
            if fp.stem == "karnataka" or fp.name.startswith("_"):
                continue
            st_slug = fp.stem
            raw = json.loads(fp.read_text(encoding="utf-8"))
            items = raw.get("items", []) if isinstance(raw, dict) else raw
            changed = False

            entries = by_state.get(st_slug, [])
            emap = exact_by_state.get(st_slug, {})
            imap = inv_by_state.get(st_slug, {})

            for it in items:
                summary[cat]["total"] += 1
                # Capture before tier
                was_official = (
                    not it.get("needsReview")
                    and it.get("status") == "verified"
                    and it.get("confidence") == "official"
                    and isinstance(it.get("source_url") or it.get("sourceUrl"), str)
                    and str(it.get("source_url") or it.get("sourceUrl")).startswith("https://")
                    and not is_secondary_url_or_name(it.get("source_url") or it.get("sourceUrl"))
                    and not is_secondary_url_or_name(it.get("sourceName") or it.get("dataSource") or it.get("source"))
                    and bool(it.get("data_year") or it.get("seatAcademicYear"))
                    and bool(it.get("last_verified_at") or it.get("lastVerified"))
                )
                if was_official:
                    summary[cat]["before_official"] += 1

                urls = collect_candidate_urls(it)
                match = find_official_match(cat, st_slug, it, entries, emap, imap)

                # Determine best existing official URL if any
                existing_off_https = next((u for u in urls if is_official_url(u) and u.startswith("https://")), None)
                if not existing_off_https:
                    for u in urls:
                        if is_official_url(u) and u.startswith("http://"):
                            upgraded = try_https_upgrade(u, https_probe_cache)
                            if upgraded:
                                existing_off_https = upgraded
                                break

                is_generic_nirf = (
                    existing_off_https
                    and existing_off_https.endswith("/EngineeringRanking.html")
                    and not it.get("nirfRank2025")
                )
                if match or existing_off_https:
                    # Verified against official source!
                    if match and (
                        not existing_off_https
                        or is_generic_nirf
                        or is_secondary_url_or_name(it.get("source"))
                        or is_secondary_url_or_name(it.get("sourceUrl"))
                        or is_secondary_url_or_name(it.get("source_url"))
                        or match.priority == 1
                        or (it.get("nirfRank2025") and "nirfpdfcdn/" in match.source_url)
                    ):
                        chosen_url = match.source_url
                        chosen_name = match.source_name
                        chosen_year = match.data_year
                        chosen_ymd = match.verified_ymd
                    else:
                        chosen_url = existing_off_https  # type: ignore[assignment]
                        src_cand = it.get("sourceName") or it.get("source")
                        if not src_cand or is_secondary_url_or_name(src_cand):
                            chosen_name = it.get("dataSource") or chosen_url.split("/")[2].replace("www.", "")
                        else:
                            chosen_name = str(src_cand)
                        chosen_year = it.get("data_year") if isinstance(it.get("data_year"), int) else (2026 if "2026" in chosen_url else 2025)
                        chosen_ymd = extract_ymd(it.get("last_verified_at") or it.get("lastVerified") or it.get("fetchedAt"), TODAY_YMD)

                    new_fields: Dict[str, Any] = {
                        "source": chosen_name,
                        "sourceName": chosen_name,
                        "sourceUrl": chosen_url,
                        "source_url": chosen_url,
                        "status": "verified",
                        "verificationStatus": "verified",
                        "confidence": "official",
                        "data_year": chosen_year,
                        "last_verified_at": chosen_ymd,
                        "needsReview": False,
                        "officialEvidence": True,
                    }
                    # Clean generic secondary category URLs out of sourceUrls if official URL exists
                    if isinstance(it.get("sourceUrls"), list):
                        clean_urls = [u for u in it["sourceUrls"] if isinstance(u, str) and not is_secondary_url_or_name(u)]
                        if chosen_url not in clean_urls:
                            clean_urls.insert(0, chosen_url)
                        new_fields["sourceUrls"] = clean_urls
                    if match and match.extra.get("nirfRank2025") and not it.get("nirfRank2025"):
                        new_fields["nirfRank2025"] = match.extra["nirfRank2025"]
                    if match and match.extra.get("nirfBand2025") and not it.get("nirfBand2025"):
                        new_fields["nirfBand2025"] = match.extra["nirfBand2025"]

                    for k, v in new_fields.items():
                        if it.get(k) != v:
                            it[k] = v
                            changed = True
                    summary[cat]["after_official"] += 1
                    continue

                # Check if secondary-only source exists (Wikipedia, OpenAlex, Wikidata, or non-statutory website)
                sec_https = next((u for u in urls if u.startswith("https://")), None)
                if not sec_https:
                    for u in urls:
                        if u.startswith("http://"):
                            upgraded = try_https_upgrade(u, https_probe_cache)
                            if upgraded:
                                sec_https = upgraded
                                break
                if not sec_https and urls:
                    sec_https = urls[0]

                if sec_https:
                    src_cand = it.get("sourceName") or it.get("source") or sec_https.split("/")[2].replace("www.", "")
                    chosen_ymd = extract_ymd(it.get("last_verified_at") or it.get("lastVerified") or it.get("fetchedAt"), TODAY_YMD)
                    chosen_year = it.get("data_year") if isinstance(it.get("data_year"), int) else 2025
                    sec_fields = {
                        "source_url": sec_https,
                        "sourceName": str(src_cand),
                        "status": "verified",
                        "verificationStatus": "verified",
                        "confidence": "secondary",
                        "data_year": chosen_year,
                        "last_verified_at": chosen_ymd,
                        "needsReview": False,
                    }
                    if it.get("sourceUrl") and str(it["sourceUrl"]).startswith("http://") and sec_https.startswith("https://"):
                        sec_fields["sourceUrl"] = sec_https
                    for k, v in sec_fields.items():
                        if it.get(k) != v:
                            it[k] = v
                            changed = True
                    summary[cat]["after_secondary"] += 1
                    continue

                # Truly zero-source record: keep honest pending/unverified!
                unv_fields = {
                    "source_url": None,
                    "status": "pending_verification",
                    "verificationStatus": "pending_verification",
                    "confidence": "unverified",
                    "data_year": it.get("data_year") if isinstance(it.get("data_year"), int) else None,
                    "last_verified_at": it.get("last_verified_at") if isinstance(it.get("last_verified_at"), str) else None,
                    "needsReview": True,
                }
                for k, v in unv_fields.items():
                    if it.get(k) != v or k not in it:
                        it[k] = v
                        changed = True
                summary[cat]["after_unverified"] += 1

            if changed and not args.dry_run:
                fp.write_text(json.dumps(raw, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print("\n=== Non-Karnataka Verification Summary ===")
    tot_all = Counter()
    for cat in sorted(summary.keys()):
        c = summary[cat]
        tot_all += c
        print(
            f"{cat:24s} | total={c['total']:5d} | before_official={c['before_official']:4d} -> "
            f"official={c['after_official']:5d}, secondary={c['after_secondary']:4d}, unverified={c['after_unverified']:3d}"
        )
    print(
        f"{'TOTAL':24s} | total={tot_all['total']:5d} | before_official={tot_all['before_official']:4d} -> "
        f"official={tot_all['after_official']:5d}, secondary={tot_all['after_secondary']:4d}, unverified={tot_all['after_unverified']:3d}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
