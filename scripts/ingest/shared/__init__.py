"""Shared ingestion contract for EduSelect data-staging pipelines."""
from .states import CANONICAL_STATES, STATE_CODES, canonicalize_state, is_karnataka
from .normalizer import (
    normalize_name,
    normalize_pincode,
    normalize_type,
    normalize_website,
    normalize_email,
    normalize_phone,
    normalize_year,
    normalize_record,
)
from .ids import CATEGORY_PREFIXES, slugify, generate_id
from .http_client import ThrottledHttpClient
from .validator import validate_staged_file, validate_record

__all__ = [
    "CANONICAL_STATES",
    "STATE_CODES",
    "canonicalize_state",
    "is_karnataka",
    "normalize_name",
    "normalize_pincode",
    "normalize_type",
    "normalize_website",
    "normalize_email",
    "normalize_phone",
    "normalize_year",
    "normalize_record",
    "CATEGORY_PREFIXES",
    "slugify",
    "generate_id",
    "ThrottledHttpClient",
    "validate_staged_file",
    "validate_record",
]
