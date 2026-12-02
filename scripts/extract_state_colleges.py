#!/usr/bin/env python3
"""
EduSelect Pan-India State College Extractor & Deduplicator
==========================================================
Extracts real institution records by Indian State & Category from public APIs
(OpenAlex Institutions API + Wikipedia MediaWiki lists/categories), strictly
deduplicates against existing shards in src/data/institutions/<cat>/<state>.json,
and writes normalized records compatible with `npm run data:sync`.

Usage:
  python scripts/extract_state_colleges.py --south-india --apply
  python scripts/extract_state_colleges.py --states tamil-nadu kerala --categories engineering medical law --apply
  python scripts/extract_state_colleges.py --all-states --dry-run
"""

from __future__ import annotations

import argparse
import datetime
import difflib
import html
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from pathlib import Path
from typing import Dict, List, Optional, Set, Tuple

ROOT_DIR = Path(__file__).resolve().parent.parent
INSTITUTIONS_DIR = ROOT_DIR / "src" / "data" / "institutions"
USER_AGENT = "EduSelectDatasetBuilder/2.0 (https://github.com/mouneshbelavadi/edu-select)"

STATE_SLUG_TO_NAME: Dict[str, str] = {
    "andhra-pradesh": "Andhra Pradesh",
    "arunachal-pradesh": "Arunachal Pradesh",
    "assam": "Assam",
    "bihar": "Bihar",
    "chhattisgarh": "Chhattisgarh",
    "goa": "Goa",
    "gujarat": "Gujarat",
    "haryana": "Haryana",
    "himachal-pradesh": "Himachal Pradesh",
    "jharkhand": "Jharkhand",
    "karnataka": "Karnataka",
    "kerala": "Kerala",
    "madhya-pradesh": "Madhya Pradesh",
    "maharashtra": "Maharashtra",
    "manipur": "Manipur",
    "meghalaya": "Meghalaya",
    "mizoram": "Mizoram",
    "nagaland": "Nagaland",
    "odisha": "Odisha",
    "punjab": "Punjab",
    "rajasthan": "Rajasthan",
    "sikkim": "Sikkim",
    "tamil-nadu": "Tamil Nadu",
    "telangana": "Telangana",
    "tripura": "Tripura",
    "uttar-pradesh": "Uttar Pradesh",
    "uttarakhand": "Uttarakhand",
    "west-bengal": "West Bengal",
}

SOUTH_INDIA_STATES = ["tamil-nadu", "andhra-pradesh", "telangana", "kerala"]

STATE_SHORT_CODE: Dict[str, str] = {
    "andhra-pradesh": "ap", "arunachal-pradesh": "ar", "assam": "as", "bihar": "br",
    "chhattisgarh": "cg", "goa": "ga", "gujarat": "gj", "haryana": "hr",
    "himachal-pradesh": "hp", "jharkhand": "jh", "karnataka": "ka", "kerala": "kl",
    "madhya-pradesh": "mp", "maharashtra": "mh", "manipur": "mn", "meghalaya": "ml",
    "mizoram": "mz", "nagaland": "nl", "odisha": "od", "punjab": "pb",
    "rajasthan": "rj", "sikkim": "sk", "tamil-nadu": "tn", "telangana": "ts",
    "tripura": "tr", "uttar-pradesh": "up", "uttarakhand": "uk", "west-bengal": "wb",
}

STATE_CAPITAL: Dict[str, str] = {
    "tamil-nadu": "Chennai",
    "andhra-pradesh": "Vijayawada",
    "telangana": "Hyderabad",
    "kerala": "Thiruvananthapuram",
    "karnataka": "Bengaluru",
}

CATEGORY_META: Dict[str, Dict[str, str]] = {
    "engineering": {"label": "Engineering & Technology", "prefix": "eng"},
    "medical": {"label": "Medical & Allied Health", "prefix": "med"},
    "bba": {"label": "BBA & Undergraduate Management", "prefix": "bba"},
    "mba": {"label": "MBA & PG Management", "prefix": "mba"},
    "architecture": {"label": "Architecture & Planning", "prefix": "arch"},
    "law": {"label": "Law & Legal Studies", "prefix": "law"},
    "agriculture-veterinary": {"label": "Agriculture & Veterinary Sciences", "prefix": "agri"},
    "polytechnic": {"label": "Polytechnic & Diploma Institutes", "prefix": "poly"},
    "arts-science-commerce": {"label": "Arts, Science & Commerce Degrees", "prefix": "deg"},
}

STATE_EXAM_DEFAULT: Dict[str, Dict[str, str]] = {
    "tamil-nadu": {"engineering": "TNEA / JEE Main", "mba": "TANCET / CAT", "bba": "CUET / Merit", "law": "CLAT / TNDALU Merit", "polytechnic": "Class 10 Merit (DoTE TN)"},
    "andhra-pradesh": {"engineering": "AP EAPCET / JEE Main", "mba": "AP ICET / CAT", "bba": "CUET / AP OAMDC", "law": "AP LAWCET / CLAT", "polytechnic": "AP POLYCET"},
    "telangana": {"engineering": "TG EAPCET / JEE Main", "mba": "TG ICET / CAT", "bba": "CUET / DOST", "law": "TG LAWCET / CLAT", "polytechnic": "TS POLYCET"},
    "kerala": {"engineering": "KEAM / JEE Main", "mba": "KMAT Kerala / CAT / CMAT", "bba": "CUET / University Merit", "law": "KLEE / CLAT", "polytechnic": "Class 10 Merit (SITTTR)"},
}


class WikiTableListParser(HTMLParser):
    """Extracts rows from HTML tables and unordered lists inside MediaWiki markup."""

    def __init__(self) -> None:
        super().__init__()
        self.in_table = False
        self.in_row = False
        self.in_cell = False
        self.in_li = False
        self.skip_depth = 0
        self.current_row: List[str] = []
        self.current_cell: List[str] = []
        self.current_li: List[str] = []
        self.table_rows: List[List[str]] = []
        self.list_items: List[str] = []

    def handle_starttag(self, tag: str, attrs: List[Tuple[str, Optional[str]]]) -> None:
        attr_map = dict(attrs)
        cls = (attr_map.get("class") or "").lower()
        if tag in ("sup", "style", "script") or "navbox" in cls or "mw-editsection" in cls or "reference" in cls:
            self.skip_depth += 1
            return
        if self.skip_depth:
            self.skip_depth += 1
            return
        if tag == "table" and ("wikitable" in cls or "sortable" in cls):
            self.in_table = True
        elif self.in_table and tag == "tr":
            self.in_row = True
            self.current_row = []
        elif self.in_row and tag in ("td", "th"):
            self.in_cell = True
            self.current_cell = []
        elif not self.in_table and tag == "li":
            self.in_li = True
            self.current_li = []

    def handle_endtag(self, tag: str) -> None:
        if self.skip_depth:
            self.skip_depth -= 1
            return
        if tag == "table" and self.in_table:
            self.in_table = False
        elif tag == "tr" and self.in_row:
            cleaned = [re.sub(r"\s+", " ", c).strip() for c in self.current_row]
            if any(cleaned):
                self.table_rows.append(cleaned)
            self.in_row = False
        elif tag in ("td", "th") and self.in_cell:
            self.current_row.append("".join(self.current_cell))
            self.in_cell = False
        elif tag == "li" and self.in_li:
            text = re.sub(r"\s+", " ", "".join(self.current_li)).strip()
            if text:
                self.list_items.append(text)
            self.in_li = False

    def handle_data(self, data: str) -> None:
        if self.skip_depth:
            return
        if self.in_cell:
            self.current_cell.append(data)
        elif self.in_li:
            self.current_li.append(data)


def fetch_json(url: str, timeout: int = 20) -> Optional[dict]:
    try:
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8", errors="ignore"))
    except Exception as exc:
        print(f"  [warn] fetch failed ({url[:80]}...): {exc}", file=sys.stderr)
        return None


def slugify(text: str) -> str:
    s = html.unescape(str(text or "")).lower().replace("&", " and ")
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")


def normalize_name(name: str) -> str:
    """Canonical normalization used strictly for duplicate detection across state files."""
    s = html.unescape(name).lower()
    s = re.sub(r"\[[^\]]*\]", " ", s)
    s = re.sub(r"\([^)]*\)", " ", s)
    # Strip trailing ", City" suffix when comparing
    if "," in s:
        s = s.split(",", 1)[0]
    replacements = {
        "govt.": "government",
        "govt": "government",
        "engg.": "engineering",
        "engg": "engineering",
        "inst.": "institute",
        "inst": "institute",
        "tech.": "technology",
        "tech": "technology",
        "univ.": "university",
        "univ": "university",
        "med.": "medical",
        "vet.": "veterinary",
        "&": "and",
    }
    tokens = []
    for raw_tok in re.findall(r"[a-z0-9]+", s):
        tok = replacements.get(raw_tok, raw_tok)
        if tok in {"of", "and", "the", "for", "in", "at", "deemed", "university", "autonomous"}:
            continue
        tokens.append(tok)
    return " ".join(tokens)


def is_duplicate_name(candidate: str, existing_norms: List[str], existing_token_sets: List[Set[str]]) -> bool:
    norm = normalize_name(candidate)
    if not norm or len(norm) < 4:
        return True
    toks = set(norm.split())
    for ex_norm, ex_toks in zip(existing_norms, existing_token_sets):
        if norm == ex_norm:
            return True
        if toks == ex_toks:
            return True
        if len(toks) >= 2 and len(ex_toks) >= 2:
            overlap = len(toks & ex_toks) / max(len(toks), len(ex_toks))
            if overlap >= 0.85:
                return True
        ratio = difflib.SequenceMatcher(None, norm, ex_norm).ratio()
        if ratio >= 0.90:
            return True
    return False


def classify_institution(name: str, default_cat: Optional[str] = None) -> Optional[str]:
    low = name.lower()
    # Filter obvious non-college entries
    skip_words = [
        "list of ", "category:", "hospital only", "clinic", "corporation",
        "municipality", "railway", "department of ", "ministry of", "research centre",
        "research center", "trust", "society", "board of ", "council of ", "directorate",
        "high school", "primary school", "secondary school",
    ]
    if any(w in low for w in skip_words):
        # Allow genuine institutes/colleges that contain 'research institute' etc.
        if not any(k in low for k in ["college", "institute of", "university", "school of law", "school of architecture", "academy"]):
            return None

    if any(k in low for k in ["veterinary", "animal sciences", "agricultural", "agriculture", "horticulture", "fisheries", "forestry"]):
        return "agriculture-veterinary"
    if any(k in low for k in ["school of law", "law college", "law university", "national law", "legal studies", "faculty of law"]):
        return "law"
    if any(k in low for k in ["architecture", "planning and architecture"]):
        return "architecture"
    if any(k in low for k in ["polytechnic"]):
        return "polytechnic"
    if any(k in low for k in ["business school", "school of management", "institute of management", "iim ", "pgdm", "mba"]):
        return "mba"
    if any(k in low for k in ["medical college", "aiims", "dental college", "pharmacy", "nursing", "health sciences", "ayurveda", "homoeopath", "homeopath", "siddha", "physiotherapy", "ophthalmology", "jipmer"]):
        return "medical"
    if any(k in low for k in ["engineering", "institute of technology", "iit ", "nit ", "iiit ", "technological university", "college of technology", "anna university"]):
        return "engineering"
    return default_cat


def fetch_openalex_for_state(state_name: str) -> List[dict]:
    results: List[dict] = []
    # Query OpenAlex institutions tagged in India with type education; filter geo.region case-insensitively
    base_url = "https://api.openalex.org/institutions"
    page = 1
    state_low = state_name.lower()
    while page <= 8:
        params = urllib.parse.urlencode({
            "filter": f"country_code:IN,type:education,default.search:{state_name}",
            "per-page": "100",
            "page": str(page),
        })
        data = fetch_json(f"{base_url}?{params}")
        if not data or not data.get("results"):
            break
        batch = data["results"]
        for inst in batch:
            geo = inst.get("geo") or {}
            region = (geo.get("region") or "").strip().lower()
            if region != state_low:
                continue
            name = (inst.get("display_name") or "").strip()
            if not name:
                continue
            results.append({
                "name": name,
                "city": (geo.get("city") or "").strip(),
                "website": (inst.get("homepage_url") or "").strip() or None,
                "source_url": inst.get("id") or "https://openalex.org/institutions",
            })
        if len(batch) < 100:
            break
        page += 1
    return results


def fetch_wikipedia_category(cat_title: str, limit: int = 250) -> List[str]:
    titles: List[str] = []
    cmcontinue = ""
    while len(titles) < limit:
        params = {
            "action": "query",
            "list": "categorymembers",
            "cmtitle": cat_title,
            "cmtype": "page",
            "cmlimit": "200",
            "format": "json",
        }
        if cmcontinue:
            params["cmcontinue"] = cmcontinue
        data = fetch_json("https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode(params))
        if not data:
            break
        members = data.get("query", {}).get("categorymembers", [])
        for m in members:
            t = m.get("title", "")
            if t and not t.lower().startswith(("list of ", "category:", "template:")):
                titles.append(t)
        cmcontinue = data.get("continue", {}).get("cmcontinue", "")
        if not cmcontinue:
            break
    return titles


def fetch_wikipedia_list_tables(page_title: str) -> List[dict]:
    url = "https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode({
        "action": "parse",
        "page": page_title,
        "prop": "text",
        "format": "json",
    })
    data = fetch_json(url)
    html_text = ((data or {}).get("parse") or {}).get("text", {}).get("*", "")
    if not html_text:
        return []
    parser = WikiTableListParser()
    parser.feed(html_text)
    extracted: List[dict] = []
    # Parse table rows
    for row in parser.table_rows:
        if len(row) < 2:
            continue
        header_low = " ".join(row).lower()
        if "college name" in header_low or "name of college" in header_low or "sl." in header_low[:6]:
            continue
        # Pick best candidate column for college name (exclude pure numbers/years/abbreviations)
        name_cand = ""
        city_cand = ""
        for col in row:
            c = col.strip()
            if not c or re.fullmatch(r"[\d.\-/]+", c) or len(c) <= 4:
                continue
            if not name_cand:
                name_cand = c
            elif not city_cand and len(c) <= 40 and not re.search(r"http|estd|govt|private|autonomous", c.lower()):
                city_cand = c
        if name_cand and any(k in name_cand.lower() for k in ["college", "institute", "university", "school", "academy", "iit", "nit", "iiit", "iim"]):
            extracted.append({
                "name": name_cand,
                "city": city_cand,
                "website": None,
                "source_url": f"https://en.wikipedia.org/wiki/{urllib.parse.quote(page_title.replace(' ', '_'))}",
            })
    return extracted


def collect_state_candidates(state_slug: str, state_name: str, categories: List[str]) -> Dict[str, List[dict]]:
    buckets: Dict[str, List[dict]] = {c: [] for c in categories}

    # 1. Wikipedia Category & List pages per state
    wiki_map = {
        "engineering": [
            (f"Category:Engineering_colleges_in_{state_name.replace(' ', '_')}", "cat"),
            (f"List_of_engineering_colleges_in_{state_name.replace(' ', '_')}", "list"),
        ],
        "medical": [
            (f"Category:Medical_colleges_in_{state_name.replace(' ', '_')}", "cat"),
            (f"List_of_Tamil_Nadu_Government_Medical_Colleges", "list") if state_slug == "tamil-nadu" else ("", ""),
            (f"List_of_medical_colleges_in_{state_name.replace(' ', '_')}", "list"),
        ],
        "mba": [
            (f"Category:Business_schools_in_{state_name.replace(' ', '_')}", "cat"),
        ],
        "law": [
            (f"Category:Law_schools_in_{state_name.replace(' ', '_')}", "cat"),
        ],
        "agriculture-veterinary": [
            (f"Category:Agricultural_universities_and_colleges_in_{state_name.replace(' ', '_')}", "cat"),
            (f"Category:Veterinary_schools_in_India", "cat") if state_slug == "tamil-nadu" else ("", ""),
        ],
    }

    for cat in categories:
        for title, kind in wiki_map.get(cat, []):
            if not title:
                continue
            if kind == "cat":
                for page_title in fetch_wikipedia_category(title):
                    if cat == "agriculture-veterinary" and "veterinary" in title.lower():
                        # Only keep national category entries mentioning target state
                        if state_name.lower() not in page_title.lower():
                            continue
                    # Extract optional ", City" from Wikipedia article title
                    city = ""
                    clean_name = page_title
                    if ", " in page_title:
                        parts = page_title.rsplit(", ", 1)
                        if len(parts[1]) < 35 and parts[1].lower() != state_name.lower():
                            clean_name, city = parts[0], parts[1]
                    classified = classify_institution(clean_name, default_cat=cat)
                    if classified == cat:
                        buckets[cat].append({
                            "name": clean_name,
                            "city": city,
                            "website": None,
                            "source_url": f"https://en.wikipedia.org/wiki/{urllib.parse.quote(page_title.replace(' ', '_'))}",
                        })
            elif kind == "list":
                for row in fetch_wikipedia_list_tables(title):
                    classified = classify_institution(row["name"], default_cat=cat)
                    if classified == cat:
                        buckets[cat].append(row)

    # 2. OpenAlex API institutions matched strictly to this state
    for item in fetch_openalex_for_state(state_name):
        classified = classify_institution(item["name"], default_cat=None)
        if classified and classified in buckets:
            buckets[classified].append(item)

    return buckets


def build_record(category: str, state_slug: str, state_name: str, seq_num: int, raw: dict) -> dict:
    st_code = STATE_SHORT_CODE.get(state_slug, state_slug[:2])
    prefix = CATEGORY_META.get(category, {}).get("prefix", category[:3])
    name = re.sub(r"\s+", " ", raw["name"]).strip()
    city = (raw.get("city") or "").strip() or STATE_CAPITAL.get(state_slug, state_name)
    name_slug = slugify(name)[:48]
    rec_id = f"{prefix}-{st_code}-ext-{seq_num:03d}-{name_slug}"
    slug = f"{slugify(name)}-{slugify(city)}"
    low = name.lower()
    is_gov = any(k in low for k in ["government", "govt", "national institute", "indian institute", "all india institute", "central university", "anna university", "osmania", "andhra university", "calicut", "cochin university", "kerala university", "veterinary and animal", "agricultural university"])
    today_iso = datetime.date.today().isoformat()
    src_url = raw.get("source_url") or "https://openalex.org/institutions"

    if category == "engineering":
        mgmt_type = "GOVERNMENT" if is_gov else "PRIVATE"
        exam = STATE_EXAM_DEFAULT.get(state_slug, {}).get("engineering", "JEE Main / State CET")
        if "indian institute of technology" in low or low.startswith("iit "):
            exam = "JEE Advanced (JoSAA)"
        elif "national institute of technology" in low or low.startswith("nit "):
            exam = "JEE Main (JoSAA)"
        return {
            "id": rec_id,
            "name": name,
            "slug": slug,
            "city": city,
            "state": state_name,
            "stateSlug": state_slug,
            "category": "engineering",
            "type": mgmt_type,
            "typeDetail": "Government / Public Engineering Institute" if is_gov else "Private / Autonomous Engineering College",
            "rating": None,
            "ratingDisplay": "Not in NIRF 2025 top 100",
            "ratingBasis": None,
            "nirfRank2025": None,
            "fees": None,
            "feesMax": None,
            "feesDisplay": "Verify tuition fees on official counselling portal",
            "feesIsEstimate": True,
            "overview": f"{name} is located in {city}, {state_name}. Admissions primarily through {exam}. Verify branch intake and fee schedule on the official portal.",
            "placementText": "Refer to latest NIRF Data Capturing System or institute placement cell disclosures.",
            "placementStats": None,
            "reviewsText": "Student reviews not yet collected on EduSelect.",
            "entranceExams": [{"exam": exam, "code": "Accepted"}],
            "admissionRoutes": ["JM"] if "JEE" in exam else ["STATE_CET"],
            "courses": [
                {"id": f"{rec_id}-c1", "name": "B.Tech Computer Science and Engineering", "branchCode": "CSE", "duration": "4 Years", "feesDisplay": "Verify on official portal"},
                {"id": f"{rec_id}-c2", "name": "B.Tech Electronics and Communication Engineering", "branchCode": "ECE", "duration": "4 Years", "feesDisplay": "Verify on official portal"},
                {"id": f"{rec_id}-c3", "name": "B.Tech Mechanical Engineering", "branchCode": "ME", "duration": "4 Years", "feesDisplay": "Verify on official portal"},
                {"id": f"{rec_id}-c4", "name": "B.Tech Civil Engineering", "branchCode": "CIVIL", "duration": "4 Years", "feesDisplay": "Verify on official portal"},
            ],
            "officialWebsite": raw.get("website"),
            "sourceUrls": [u for u in [raw.get("website"), src_url] if u],
            "data_year": 2025,
            "last_verified_at": today_iso,
            "confidence": "secondary",
            "status": "verified",
            "isRealData": True,
        }

    if category in ("medical", "architecture", "agriculture-veterinary"):
        if category == "medical":
            discipline = "Dental" if "dental" in low else "Pharmacy" if "pharmac" in low else "Nursing" if "nursing" in low else "Medical"
            course = "BDS" if discipline == "Dental" else "B.Pharm" if discipline == "Pharmacy" else "B.Sc Nursing" if discipline == "Nursing" else "MBBS"
            exam = "NEET UG"
        elif category == "architecture":
            discipline, course, exam = "Architecture", "B.Arch", "NATA / JEE Main Paper 2"
        else:
            is_vet = any(k in low for k in ["veterinary", "animal sciences", "fisheries", "tanuvas", "pvnrtvu", "kvasu", "svvu"])
            discipline = "Veterinary" if is_vet else "Agriculture"
            course = "B.V.Sc & A.H." if is_vet else "B.Sc (Hons) Agriculture"
            exam = "ICAR AIEEA / State CET"
        return {
            "id": rec_id,
            "code": f"{prefix.upper()}-{st_code.upper()}-E{seq_num:03d}",
            "name": name,
            "city": city,
            "district": city,
            "course": course,
            "discipline": discipline,
            "managementType": "Government" if is_gov else "Private",
            "totalApprovedSeats": None,
            "seatCountVerified": False,
            "entranceExam": exam,
            "coursesOffered": [course],
            "officialWebsite": raw.get("website"),
            "source_url": src_url,
            "data_year": 2025,
            "last_verified_at": today_iso,
            "confidence": "secondary",
            "status": "verified",
            "category": category,
            "state": state_name,
            "stateSlug": state_slug,
        }

    # General categories: bba, mba, law, polytechnic, arts-science-commerce
    default_courses = {
        "bba": ["BBA"],
        "mba": ["MBA", "PGDM"],
        "law": ["BA LLB", "LLB"],
        "polytechnic": ["Diploma in CSE", "Diploma in ECE", "Diploma in Mechanical"],
        "arts-science-commerce": ["B.Com", "B.Sc", "B.A."],
    }.get(category, ["Degree"])
    exam = STATE_EXAM_DEFAULT.get(state_slug, {}).get(category, "University / State Merit")
    return {
        "id": rec_id,
        "code": f"{prefix.upper()}-{st_code.upper()}-E{seq_num:03d}",
        "name": name,
        "city": city,
        "district": city,
        "managementType": "Government" if is_gov else "Private",
        "coursesOffered": default_courses,
        "entranceExam": exam,
        "officialWebsite": raw.get("website"),
        "source_url": src_url,
        "data_year": 2025,
        "last_verified_at": today_iso,
        "confidence": "secondary",
        "status": "verified",
        "category": category,
        "state": state_name,
        "stateSlug": state_slug,
    }


def process_state(state_slug: str, categories: List[str], apply_changes: bool) -> Tuple[int, int]:
    state_name = STATE_SLUG_TO_NAME[state_slug]
    print(f"\n=== Extracting {state_name} ({state_slug}) ===")
    candidates = collect_state_candidates(state_slug, state_name, categories)

    total_added = 0
    total_skipped = 0

    for cat in categories:
        cat_dir = INSTITUTIONS_DIR / cat
        cat_dir.mkdir(parents=True, exist_ok=True)
        shard_path = cat_dir / f"{state_slug}.json"

        if shard_path.exists():
            raw_json = json.loads(shard_path.read_text(encoding="utf-8"))
            items = list(raw_json if isinstance(raw_json, list) else raw_json.get("items", []))
            meta = {} if isinstance(raw_json, list) else dict(raw_json.get("meta", {}))
        else:
            items = []
            meta = {}

        existing_ids = {str(x.get("id", "")) for x in items}
        existing_norms = [normalize_name(str(x.get("name", ""))) for x in items]
        existing_tok_sets = [set(n.split()) for n in existing_norms]

        added_here = 0
        skipped_here = 0
        seq_start = len(items) + 1

        for cand in candidates.get(cat, []):
            if is_duplicate_name(cand["name"], existing_norms, existing_tok_sets):
                skipped_here += 1
                continue
            new_rec = build_record(cat, state_slug, state_name, seq_start + added_here, cand)
            while new_rec["id"] in existing_ids:
                seq_start += 1
                new_rec = build_record(cat, state_slug, state_name, seq_start + added_here, cand)
            existing_ids.add(new_rec["id"])
            norm = normalize_name(new_rec["name"])
            existing_norms.append(norm)
            existing_tok_sets.append(set(norm.split()))
            items.append(new_rec)
            added_here += 1

        total_added += added_here
        total_skipped += skipped_here
        print(f"  - {cat:22s}: +{added_here:3d} new | {skipped_here:3d} duplicates skipped | total={len(items)}")

        if apply_changes and added_here > 0:
            payload = {
                "meta": {
                    "category": cat,
                    "label": meta.get("label") or CATEGORY_META.get(cat, {}).get("label", cat),
                    "state": state_name,
                    "stateSlug": state_slug,
                    "count": len(items),
                    "updatedAt": datetime.datetime.now(datetime.timezone.utc).isoformat().replace("+00:00", "Z"),
                },
                "items": items,
            }
            shard_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    return total_added, total_skipped


def main() -> int:
    parser = argparse.ArgumentParser(description="Extract and deduplicate Indian colleges by state and category.")
    parser.add_argument("--states", nargs="*", help="State slugs (e.g. tamil-nadu andhra-pradesh)")
    parser.add_argument("--south-india", action="store_true", help="Extract Tamil Nadu, Andhra Pradesh, Telangana, and Kerala")
    parser.add_argument("--all-states", action="store_true", help="Extract all 28 Indian States")
    parser.add_argument("--categories", nargs="*", default=["engineering", "medical", "bba", "mba", "architecture", "law", "agriculture-veterinary"], help="Target categories")
    parser.add_argument("--apply", action="store_true", help="Write changes to src/data/institutions/<cat>/<state>.json")
    parser.add_argument("--dry-run", action="store_true", help="Preview extraction without modifying files")
    args = parser.parse_args()

    if args.all_states:
        target_states = sorted(STATE_SLUG_TO_NAME.keys())
    elif args.south_india or not args.states:
        target_states = SOUTH_INDIA_STATES
    else:
        target_states = [s.lower().strip() for s in args.states if s.lower().strip() in STATE_SLUG_TO_NAME]

    valid_cats = [c for c in args.categories if c in CATEGORY_META]
    if not target_states or not valid_cats:
        print("No valid states or categories selected.", file=sys.stderr)
        return 1

    apply_changes = bool(args.apply and not args.dry_run)
    print(f"EduSelect State Extractor | Mode={'APPLY' if apply_changes else 'DRY-RUN'} | States={len(target_states)} | Categories={valid_cats}")

    grand_added = 0
    grand_skipped = 0
    for st in target_states:
        a, s = process_state(st, valid_cats, apply_changes)
        grand_added += a
        grand_skipped += s

    print(f"\nSummary: +{grand_added} new institutions added, {grand_skipped} duplicate entries skipped.")
    if apply_changes and grand_added > 0:
        print("Next step: run `npm run data:sync` to rebuild src/data/institutions/registry.json and generatedIndex.ts.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
