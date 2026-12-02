"""JSON-schema validator for staged institution files."""
import json
import re
from pathlib import Path
from typing import Any, Dict, List, Tuple
from .states import CANONICAL_STATES
from .ids import CATEGORY_PREFIXES

_PIN_RE = re.compile(r"^[1-9][0-9]{5}$")
_URL_RE = re.compile(r"^https?://.+")


def validate_record(rec: Dict[str, Any]) -> List[str]:
    errs: List[str] = []
    for req in ("id", "name", "category", "state", "stateSlug", "source", "sourceUrl", "fetchedAt"):
        if not rec.get(req):
            errs.append(f"missing required field '{req}'")
    if rec.get("category") and rec["category"] not in CATEGORY_PREFIXES:
        errs.append(f"invalid category '{rec['category']}'")
    if rec.get("stateSlug") and rec["stateSlug"] not in CANONICAL_STATES:
        errs.append(f"invalid stateSlug '{rec['stateSlug']}'")
    if rec.get("pincode") and not _PIN_RE.match(str(rec["pincode"])):
        errs.append(f"invalid pincode '{rec['pincode']}'")
    if rec.get("sourceUrl") and not _URL_RE.match(str(rec["sourceUrl"])):
        errs.append(f"invalid sourceUrl '{rec['sourceUrl']}'")
    return errs


def validate_staged_file(path: Path) -> Tuple[int, List[str]]:
    data = json.loads(path.read_text(encoding="utf-8"))
    items = data if isinstance(data, list) else data.get("items", [])
    errors: List[str] = []
    for idx, rec in enumerate(items):
        for e in validate_record(rec):
            errors.append(f"{path.name}[{idx}]: {e}")
    return len(items), errors
