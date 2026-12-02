"""Shared record normalizer and field validators."""
import re
from typing import Any, Dict, Optional
from .states import canonicalize_state
from .ids import generate_id

_PINCODE_RE = re.compile(r"^[1-9][0-9]{5}$")
_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def normalize_name(name: Optional[str]) -> str:
    if not name:
        return ""
    return re.sub(r"\s+", " ", str(name).strip())


def normalize_pincode(raw: Any) -> Optional[str]:
    if raw is None:
        return None
    digits = re.sub(r"\D", "", str(raw))
    return digits if _PINCODE_RE.match(digits) else None


def normalize_type(raw: Optional[str]) -> Optional[str]:
    if not raw:
        return None
    low = str(raw).strip().lower()
    if "deemed" in low:
        return "Deemed"
    if "autonomous" in low:
        return "Autonomous"
    if "unaided" in low:
        return "Private"
    if "aided" in low:
        return "Aided"
    if any(k in low for k in ("govt", "government", "central", "state", "public", "national institute", "iit", "nit", "iiit", "iim", "aiims")):
        return "Government"
    if any(k in low for k in ("private", "unaided", "self-financing", "self financing")):
        return "Private"
    return None


def normalize_website(raw: Optional[str]) -> Optional[str]:
    if not raw:
        return None
    s = str(raw).strip()
    if not s or s.lower() in ("na", "n/a", "none", "null", "-"):
        return None
    if not s.startswith(("http://", "https://")):
        s = "https://" + s.lstrip("/")
    return s if "." in s else None


def normalize_email(raw: Optional[str]) -> Optional[str]:
    if not raw:
        return None
    s = str(raw).strip().lower()
    return s if _EMAIL_RE.match(s) else None


def normalize_phone(raw: Optional[str]) -> Optional[str]:
    if not raw:
        return None
    s = re.sub(r"[^\d+\-\s]", "", str(raw)).strip()
    digits = re.sub(r"\D", "", s)
    return s if len(digits) >= 7 else None


def normalize_year(raw: Any) -> Optional[int]:
    if raw is None:
        return None
    m = re.search(r"\b(18\d{2}|19\d{2}|20[0-2]\d)\b", str(raw))
    return int(m.group(1)) if m else None


def normalize_record(
    raw: Dict[str, Any],
    category: str,
    state_raw: str,
    seq: int,
    source: str,
    source_url: str,
    fetched_at: str,
) -> Optional[Dict[str, Any]]:
    name = normalize_name(raw.get("name"))
    st = canonicalize_state(state_raw or raw.get("state"))
    if not name or not st:
        return None
    state_slug, state_name = st
    rec_id = raw.get("id") or generate_id(category, state_slug, seq, name)
    return {
        "id": rec_id,
        "name": name,
        "category": category,
        "state": state_name,
        "stateSlug": state_slug,
        "city": normalize_name(raw.get("city")) or None,
        "district": normalize_name(raw.get("district")) or None,
        "pincode": normalize_pincode(raw.get("pincode")),
        "type": normalize_type(raw.get("type") or raw.get("managementType")),
        "affiliation": normalize_name(raw.get("affiliation")) or None,
        "website": normalize_website(raw.get("website") or raw.get("officialWebsite")),
        "email": normalize_email(raw.get("email")),
        "phone": normalize_phone(raw.get("phone")),
        "establishedYear": normalize_year(raw.get("establishedYear") or raw.get("established")),
        "coursesOffered": raw.get("coursesOffered") or None,
        "aicteId": raw.get("aicteId") or None,
        "nmcId": raw.get("nmcId") or None,
        "aisheCode": raw.get("aisheCode") or None,
        "lat": raw.get("lat") if isinstance(raw.get("lat"), (int, float)) else None,
        "lng": raw.get("lng") if isinstance(raw.get("lng"), (int, float)) else None,
        "source": source,
        "sourceUrl": source_url,
        "fetchedAt": fetched_at,
    }
