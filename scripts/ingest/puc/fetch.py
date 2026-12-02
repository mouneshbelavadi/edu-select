"""PUC / +2 (Class 11-12) ingestion pipeline.

Strictly skips Karnataka (`karnataka`) per project policy.
Supports manual-drop files in `data-staging/manual-drop/puc/` and
Wikipedia MediaWiki API category harvesting for all 35 non-Karnataka states/UTs.
"""
from __future__ import annotations

import csv
import datetime as dt
import json
import re
import sys
import urllib.parse
from pathlib import Path
from typing import Any, Dict, List, Optional

ROOT = Path(__file__).resolve().parents[3]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from scripts.ingest.shared import (  # noqa: E402
    CANONICAL_STATES,
    ThrottledHttpClient,
    canonicalize_state,
    is_karnataka,
    normalize_record,
    validate_staged_file,
)

CATEGORY = "puc"
STAGING_DIR = ROOT / "data-staging" / CATEGORY
RAW_DIR = STAGING_DIR / "raw"
NORM_DIR = STAGING_DIR / "normalized"
MANUAL_DROP_DIR = ROOT / "data-staging" / "manual-drop" / CATEGORY
CHECKPOINT_PATH = STAGING_DIR / "checkpoint.json"
CACHE_DIR = STAGING_DIR / ".cache"

WIKI_API = "https://en.wikipedia.org/w/api.php"

_PUC_KEYWORDS = re.compile(
    r"\b(junior\s+college|higher\s+secondary|senior\s+secondary|inter\s+college|"
    r"intermediate\s+college|pre[- ]university|pu\s+college|\+2|h\.?s\.?s\.?)\b",
    re.IGNORECASE,
)


def _now_iso() -> str:
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()


def _load_checkpoint() -> Dict[str, Any]:
    if CHECKPOINT_PATH.exists():
        return json.loads(CHECKPOINT_PATH.read_text(encoding="utf-8"))
    return {"completed": [], "skipped": ["karnataka"], "stats": {}}


def _save_checkpoint(ckpt: Dict[str, Any]) -> None:
    STAGING_DIR.mkdir(parents=True, exist_ok=True)
    CHECKPOINT_PATH.write_text(json.dumps(ckpt, indent=2), encoding="utf-8")


def _load_manual_drop() -> Dict[str, List[Dict[str, Any]]]:
    by_state: Dict[str, List[Dict[str, Any]]] = {}
    if not MANUAL_DROP_DIR.exists():
        return by_state
    for path in sorted(MANUAL_DROP_DIR.iterdir()):
        if not path.is_file():
            continue
        rows: List[Dict[str, Any]] = []
        if path.suffix.lower() == ".csv":
            with path.open("r", encoding="utf-8-sig", newline="") as f:
                rows = list(csv.DictReader(f))
        elif path.suffix.lower() == ".json":
            data = json.loads(path.read_text(encoding="utf-8"))
            rows = data if isinstance(data, list) else data.get("items", [])
        elif path.suffix.lower() == ".jsonl":
            for line in path.read_text(encoding="utf-8").splitlines():
                if line.strip():
                    rows.append(json.loads(line))
        for r in rows:
            st_raw = r.get("state") or r.get("stateSlug") or path.stem
            if is_karnataka(st_raw):
                continue
            st = canonicalize_state(st_raw)
            if st:
                r["_source"] = f"manual-drop:{path.name}"
                r["_sourceUrl"] = f"file://{path.name}"
                by_state.setdefault(st[0], []).append(r)
    return by_state


def _fetch_wiki_category(client: ThrottledHttpClient, cat_title: str, limit: int = 200) -> List[str]:
    titles: List[str] = []
    cmcontinue: Optional[str] = None
    while len(titles) < limit:
        params = {
            "action": "query",
            "list": "categorymembers",
            "cmtitle": cat_title,
            "cmtype": "page",
            "cmlimit": str(min(50, limit - len(titles))),
            "format": "json",
        }
        if cmcontinue:
            params["cmcontinue"] = cmcontinue
        url = f"{WIKI_API}?{urllib.parse.urlencode(params)}"
        raw = client.get(url)
        if not raw:
            break
        data = json.loads(raw.decode("utf-8"))
        members = data.get("query", {}).get("categorymembers", [])
        for m in members:
            t = m.get("title", "")
            if t and not t.startswith("List of "):
                titles.append(t)
        cmcontinue = data.get("continue", {}).get("cmcontinue")
        if not cmcontinue:
            break
    return titles


def _fetch_state_from_wiki(client: ThrottledHttpClient, state_name: str) -> List[Dict[str, Any]]:
    candidates: List[Dict[str, Any]] = []
    seen: set[str] = set()
    wiki_state = state_name.replace(" ", "_")

    direct_cats = [
        f"Category:Junior_colleges_in_{wiki_state}",
        f"Category:Higher_secondary_schools_in_{wiki_state}",
    ]
    for cat in direct_cats:
        for title in _fetch_wiki_category(client, cat, limit=150):
            if title not in seen:
                seen.add(title)
                candidates.append({
                    "name": title,
                    "state": state_name,
                    "_source": "wikipedia-category",
                    "_sourceUrl": f"https://en.wikipedia.org/wiki/{urllib.parse.quote(cat)}",
                })

    broad_cat = f"Category:High_schools_and_secondary_schools_in_{wiki_state}"
    for title in _fetch_wiki_category(client, broad_cat, limit=200):
        if title not in seen and _PUC_KEYWORDS.search(title):
            seen.add(title)
            candidates.append({
                "name": title,
                "state": state_name,
                "_source": "wikipedia-category",
                "_sourceUrl": f"https://en.wikipedia.org/wiki/{urllib.parse.quote(broad_cat)}",
            })
    return candidates


def main() -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    NORM_DIR.mkdir(parents=True, exist_ok=True)

    ckpt = _load_checkpoint()
    manual_by_state = _load_manual_drop()
    client = ThrottledHttpClient(cache_dir=CACHE_DIR, min_interval_sec=1.0, timeout=20)
    fetched_at = _now_iso()

    total_records = 0
    total_errors = 0

    for state_slug, state_name in CANONICAL_STATES.items():
        if state_slug == "karnataka":
            print(f"[SKIP] {state_slug} (Karnataka PU skipped per rule)")
            continue

        if state_slug in ckpt.get("completed", []) and (NORM_DIR / f"{state_slug}.json").exists():
            count, errs = validate_staged_file(NORM_DIR / f"{state_slug}.json")
            total_records += count
            total_errors += len(errs)
            print(f"[RESUME] {state_slug}: {count} records (errors={len(errs)})")
            continue

        raw_rows: List[Dict[str, Any]] = []
        if state_slug in manual_by_state:
            raw_rows.extend(manual_by_state[state_slug])

        wiki_rows = _fetch_state_from_wiki(client, state_name)
        seen_names = {r.get("name", "").strip().lower() for r in raw_rows}
        for wr in wiki_rows:
            if wr["name"].strip().lower() not in seen_names:
                raw_rows.append(wr)
                seen_names.add(wr["name"].strip().lower())

        (RAW_DIR / f"{state_slug}.json").write_text(
            json.dumps(raw_rows, indent=2, ensure_ascii=False), encoding="utf-8"
        )

        normalized: List[Dict[str, Any]] = []
        for idx, r in enumerate(raw_rows, start=1):
            rec = normalize_record(
                raw=r,
                category=CATEGORY,
                state_raw=state_name,
                seq=idx,
                source=r.get("_source", "wikipedia-category"),
                source_url=r.get("_sourceUrl", WIKI_API),
                fetched_at=fetched_at,
            )
            if rec:
                normalized.append(rec)

        norm_path = NORM_DIR / f"{state_slug}.json"
        norm_path.write_text(
            json.dumps(normalized, indent=2, ensure_ascii=False), encoding="utf-8"
        )

        count, errs = validate_staged_file(norm_path)
        total_records += count
        total_errors += len(errs)

        ckpt.setdefault("completed", []).append(state_slug)
        ckpt.setdefault("stats", {})[state_slug] = {"count": count, "errors": len(errs)}
        _save_checkpoint(ckpt)
        print(f"[OK] {state_slug}: {count} records (errors={len(errs)})")

    print(f"\nDONE: 35 non-Karnataka states/UTs processed, {total_records} total records, {total_errors} validation errors.")


if __name__ == "__main__":
    from scripts.ingest.puc.official_extract import extract
    extract()
