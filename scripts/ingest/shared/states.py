"""Canonical 28 Indian States + 8 Union Territories state mapper."""
import re
from typing import Optional, Tuple

CANONICAL_STATES = {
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
    "andaman-and-nicobar-islands": "Andaman and Nicobar Islands",
    "chandigarh": "Chandigarh",
    "dadra-and-nagar-haveli-and-daman-and-diu": "Dadra and Nagar Haveli and Daman and Diu",
    "delhi": "Delhi",
    "jammu-and-kashmir": "Jammu and Kashmir",
    "ladakh": "Ladakh",
    "lakshadweep": "Lakshadweep",
    "puducherry": "Puducherry",
}

STATE_CODES = {
    "andhra-pradesh": "ap", "arunachal-pradesh": "ar", "assam": "as", "bihar": "br",
    "chhattisgarh": "cg", "goa": "ga", "gujarat": "gj", "haryana": "hr",
    "himachal-pradesh": "hp", "jharkhand": "jh", "karnataka": "ka", "kerala": "kl",
    "madhya-pradesh": "mp", "maharashtra": "mh", "manipur": "mn", "meghalaya": "ml",
    "mizoram": "mz", "nagaland": "nl", "odisha": "od", "punjab": "pb",
    "rajasthan": "rj", "sikkim": "sk", "tamil-nadu": "tn", "telangana": "ts",
    "tripura": "tr", "uttar-pradesh": "up", "uttarakhand": "uk", "west-bengal": "wb",
    "andaman-and-nicobar-islands": "an", "chandigarh": "ch",
    "dadra-and-nagar-haveli-and-daman-and-diu": "dn", "delhi": "dl",
    "jammu-and-kashmir": "jk", "ladakh": "la", "lakshadweep": "ld", "puducherry": "py",
}

_ALIASES = {
    "uttrakhand": "uttarakhand",
    "maharshtra": "maharashtra",
    "kerela": "kerala",
    "chhatisgarh": "chhattisgarh",
    "chattisgarh": "chhattisgarh",
    "uttaranchal": "uttarakhand",
    "orissa": "odisha",
    "pondicherry": "puducherry",
    "nct of delhi": "delhi",
    "new delhi": "delhi",
    "delhi ncr": "delhi",
    "jammu & kashmir": "jammu-and-kashmir",
    "j&k": "jammu-and-kashmir",
    "daman and diu": "dadra-and-nagar-haveli-and-daman-and-diu",
    "dadra and nagar haveli": "dadra-and-nagar-haveli-and-daman-and-diu",
    "dnhdd": "dadra-and-nagar-haveli-and-daman-and-diu",
    "a & n islands": "andaman-and-nicobar-islands",
    "andaman & nicobar islands": "andaman-and-nicobar-islands",
    "uttaranchal": "uttarakhand",
    "tamilnadu": "tamil-nadu",
}


def canonicalize_state(raw: Optional[str]) -> Optional[Tuple[str, str]]:
    """Returns (state_slug, canonical_name) or None if unrecognized."""
    if not raw:
        return None
    cleaned = re.sub(r"\s+", " ", str(raw).strip().lower())
    cleaned = cleaned.replace("&", "and")
    if cleaned in _ALIASES:
        slug = _ALIASES[cleaned]
        return slug, CANONICAL_STATES[slug]
    slug_cand = re.sub(r"[^a-z0-9]+", "-", cleaned).strip("-")
    if slug_cand in CANONICAL_STATES:
        return slug_cand, CANONICAL_STATES[slug_cand]
    if slug_cand in _ALIASES:
        slug = _ALIASES[slug_cand]
        return slug, CANONICAL_STATES[slug]
    return None


def is_karnataka(raw: Optional[str]) -> bool:
    res = canonicalize_state(raw)
    return res is not None and res[0] == "karnataka"
