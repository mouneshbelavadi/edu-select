"""ID and slug generator following EduSelect repository rules."""
import html
import re
from .states import STATE_CODES

CATEGORY_PREFIXES = {
    "engineering": "eng",
    "medical": "med",
    "puc": "puc",
    "bba": "bba",
    "mba": "mba",
    "architecture": "arch",
    "agriculture-veterinary": "agri",
    "arts-science-commerce": "deg",
    "polytechnic": "poly",
    "law": "law",
}


def slugify(text: str) -> str:
    s = html.unescape(str(text or "")).lower().replace("&", " and ")
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")


def generate_id(category: str, state_slug: str, seq: int, name: str) -> str:
    prefix = CATEGORY_PREFIXES.get(category, category[:4])
    st_code = STATE_CODES.get(state_slug, state_slug[:2])
    name_slug = slugify(name)[:44] or "inst"
    return f"{prefix}-{st_code}-stg-{seq:04d}-{name_slug}"
