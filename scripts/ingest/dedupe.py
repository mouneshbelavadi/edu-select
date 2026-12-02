#!/usr/bin/env python3
"""
EduSelect Staged Institution Deduplicator & Coverage Reporter
=============================================================
Matches staged records in data-staging/<cat>/normalized/<state>.json against
existing records in src/data/institutions/<cat>/<state>.json using normalized
name + city/district + pincode + fuzzy matching, while rejecting cross-category
BBA/Arts-Science-Commerce overlaps and logging UT skips cleanly.
"""

from __future__ import annotations

import csv
import difflib
import json
import re
from pathlib import Path
from typing import Dict, List, Optional, Tuple

from shared.states import CANONICAL_STATES
from shared.ids import CATEGORY_PREFIXES

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
STAGING_DIR = ROOT_DIR / "data-staging"
LIVE_DIR = ROOT_DIR / "src" / "data" / "institutions"
REPORTS_DIR = STAGING_DIR / "reports"

_PIN_RE = re.compile(r"^[1-9][0-9]{5}$")
_BBA_STRICT_RE = re.compile(
    r"\b(bba|bms|bbm|business\s+administration|business\s+management|management\s+studies|school\s+of\s+management|institute\s+of\s+management|commerce\s+and\s+management)\b",
    re.I,
)
_UT_SLUGS = {
    "andaman-and-nicobar-islands",
    "chandigarh",
    "dadra-and-nagar-haveli-and-daman-and-diu",
    "delhi",
    "jammu-and-kashmir",
    "ladakh",
    "lakshadweep",
    "puducherry",
}


def canonical_name(name: str) -> str:
    s = re.sub(r"\([^)]*\)", " ", str(name or "").lower())
    replacements = {
        "engg": "engineering",
        "inst": "institute",
        "tech": "technology",
        "univ": "university",
        "govt": "government",
        "med": "medical",
        "vet": "veterinary",
        "&": "and",
    }
    tokens: List[str] = []
    for tok in re.findall(r"[a-z0-9]+", s):
        tok = replacements.get(tok, tok)
        if tok in {"of", "and", "the", "for", "in", "at", "campus"}:
            continue
        tokens.append(tok)
    return " ".join(tokens)


def match_score(cand: dict, existing: dict) -> float:
    if cand.get("id") == existing.get("id") or (cand.get("nmcId") and cand.get("nmcId") == existing.get("nmcId")):
        return 1.0
    n1 = canonical_name(cand.get("name", ""))
    n2 = canonical_name(existing.get("name", ""))
    if not n1 or not n2:
        return 0.0
    if n1 == n2:
        score = 0.95
    else:
        t1, t2 = set(n1.split()), set(n2.split())
        jaccard = len(t1 & t2) / max(len(t1 | t2), 1)
        seq = difflib.SequenceMatcher(None, n1, n2).ratio()
        score = 0.55 * seq + 0.45 * jaccard

    c1 = (cand.get("city") or cand.get("district") or "").strip().lower()
    c2 = (existing.get("city") or existing.get("district") or "").strip().lower()
    if c1 and c2 and c1 == c2:
        score = min(1.0, score + 0.05)

    p1, p2 = cand.get("pincode"), existing.get("pincode")
    if p1 and p2 and str(p1) == str(p2):
        score = min(1.0, score + 0.05)

    return round(score, 4)


def classify_decision(score: float) -> str:
    if score >= 0.88:
        return "auto-match"
    if score >= 0.72:
        return "needs-review"
    return "new"


def load_items(path: Path) -> List[dict]:
    if not path.exists():
        return []
    data = json.loads(path.read_text(encoding="utf-8"))
    return data if isinstance(data, list) else data.get("items", [])


def main() -> int:
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    csv_path = REPORTS_DIR / "match-decisions.csv"
    cov_path = REPORTS_DIR / "coverage.md"

    categories = list(CATEGORY_PREFIXES.keys())
    states = sorted(CANONICAL_STATES.keys())

    decisions: List[List[str]] = []
    before_counts: Dict[str, Dict[str, int]] = {st: {} for st in states}
    staged_counts: Dict[str, Dict[str, int]] = {st: {} for st in states}
    after_est_counts: Dict[str, Dict[str, int]] = {st: {} for st in states}

    total_staged = 0
    total_auto_match = 0
    total_needs_review = 0
    total_new = 0
    rejected_cross_cat = 0
    invalid_pincodes = 0
    seen_ids = set()
    dup_ids = 0

    fill_stats = {"website": 0, "phone": 0, "email": 0, "pincode": 0}

    for cat in categories:
        for st in states:
            live_items = load_items(LIVE_DIR / cat / f"{st}.json")
            live_by_id = {x.get("id"): x for x in live_items}
            staged_items = load_items(STAGING_DIR / cat / "normalized" / f"{st}.json")

            before_counts[st][cat] = len(live_items)
            staged_counts[st][cat] = len(staged_items)

            if st == "karnataka" or st in _UT_SLUGS:
                after_est_counts[st][cat] = len(live_items)
                continue

            deg_names = {
                canonical_name(x.get("name", ""))
                for x in load_items(STAGING_DIR / "arts-science-commerce" / "normalized" / f"{st}.json")
            }

            new_here = 0
            seen_cand_norms = set()
            live_by_norm = {}
            live_token_index: Dict[str, List[dict]] = {}
            for ex in live_items:
                enorm = canonical_name(ex.get("name", ""))
                if enorm:
                    live_by_norm.setdefault(enorm, []).append(ex)
                for tok in set(enorm.split()):
                    if len(tok) >= 3:
                        live_token_index.setdefault(tok, []).append(ex)

            for cand in staged_items:
                if cand.get("officialEvidence") is not True:
                    continue
                total_staged += 1
                cid = str(cand.get("id", ""))
                if cid in seen_ids:
                    dup_ids += 1
                seen_ids.add(cid)

                for k in fill_stats:
                    if cand.get(k):
                        fill_stats[k] += 1
                if cand.get("pincode") and not _PIN_RE.match(str(cand["pincode"])):
                    invalid_pincodes += 1

                cand_name = cand.get("name", "")
                cand_norm = canonical_name(cand_name)

                # Reject generic Arts/Science/Commerce overlap from strict BBA bucket
                if cat == "bba" and not _BBA_STRICT_RE.search(cand_name):
                    rejected_cross_cat += 1
                    decisions.append([cat, st, cid, cand_name, "", "", "0.0000", "rejected-non-bba"])
                    continue
                if cat == "bba" and cand_norm in deg_names and not re.search(r"\b(bba|bms|bbm|management)\b", cand_name, re.I):
                    rejected_cross_cat += 1
                    decisions.append([cat, st, cid, cand_name, "", "", "0.0000", "rejected-non-bba"])
                    continue
                if cand_norm in seen_cand_norms:
                    rejected_cross_cat += 1
                    decisions.append([cat, st, cid, cand_name, "", "", "1.0000", "rejected-staged-dup"])
                    continue
                seen_cand_norms.add(cand_norm)

                best_score = 0.0
                best_match: Optional[dict] = None
                if cid in live_by_id:
                    pool = [live_by_id[cid]]
                elif cand_norm in live_by_norm:
                    pool = live_by_norm[cand_norm]
                elif len(live_items) <= 250:
                    pool = live_items
                else:
                    # Indexed token blocking so large states (e.g. UP 3,900 colleges) run rapidly
                    cand_toks = [t for t in cand_norm.split() if len(t) >= 4]
                    seen_ex_ids = set()
                    pool = []
                    for t in cand_toks:
                        for ex in live_token_index.get(t, []):
                            exid = ex.get("id")
                            if exid not in seen_ex_ids:
                                seen_ex_ids.add(exid)
                                pool.append(ex)
                for ex in pool:
                    sc = match_score(cand, ex)
                    if sc > best_score:
                        best_score = sc
                        best_match = ex

                dec = classify_decision(best_score)
                if dec == "auto-match":
                    total_auto_match += 1
                elif dec == "needs-review":
                    total_needs_review += 1
                else:
                    total_new += 1
                    new_here += 1

                decisions.append([
                    cat,
                    st,
                    cid,
                    cand_name,
                    best_match.get("id", "") if best_match else "",
                    best_match.get("name", "") if best_match else "",
                    f"{best_score:.4f}",
                    dec,
                ])

            after_est_counts[st][cat] = len(live_items) + new_here

    with csv_path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["category", "stateSlug", "candidateId", "candidateName", "matchedId", "matchedName", "score", "decision"])
        writer.writerows(decisions)

    pct = lambda k: f"{(fill_stats[k] / total_staged * 100):.1f}%" if total_staged else "0.0%"

    lines = [
        "# Staged Institution Coverage & Quality Report",
        "",
        f"- **Total Non-Karnataka/Non-UT Staged Records Evaluated:** {total_staged}",
        f"- **Auto-Match (>= 0.88):** {total_auto_match}",
        f"- **Needs Review (0.72 - 0.88):** {total_needs_review}",
        f"- **Net New Validated (< 0.72):** {total_new}",
        f"- **Rejected Cross-Category / Staged Duplicates:** {rejected_cross_cat}",
        f"- **Duplicate Staged IDs:** {dup_ids}",
        f"- **Invalid Pincodes:** {invalid_pincodes}",
        f"- **Field Fill Rates (Evaluated Staged):** website={pct('website')}, phone={pct('phone')}, email={pct('email')}, pincode={pct('pincode')}",
        "",
        "## Per-State Summary (28 Active States + 8 UTs Skipped from Live 28-State Partition)",
        "",
        "| State / UT | Before (Live) | Staged | Projected After Merge |",
        "| :--- | :---: | :---: | :---: |",
    ]
    for st in states:
        b = sum(before_counts[st].values())
        s = sum(staged_counts[st].values())
        a = sum(after_est_counts[st].values())
        tag = " (Skipped - Ground Truth)" if st == "karnataka" else (" (Skipped - UT)" if st in _UT_SLUGS else "")
        lines.append(f"| {CANONICAL_STATES[st]}{tag} | {b} | {s} | {a} |")

    cov_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {csv_path} ({len(decisions)} rows) and {cov_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
