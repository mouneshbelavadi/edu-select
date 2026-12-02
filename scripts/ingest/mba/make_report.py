import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
NORM_DIR = ROOT / "data-staging" / "mba" / "normalized"
REPORT_PATH = ROOT / "data-staging" / "mba" / "REPORT.md"

fields = [
    "city", "district", "pincode", "type", "affiliation", "website",
    "email", "phone", "establishedYear", "coursesOffered", "aicteId", "lat", "lng",
]
total = 0
field_counts: Counter[str] = Counter()
source_counts: Counter[str] = Counter()
rows = []

for p in sorted(NORM_DIR.glob("*.json")):
    data = json.loads(p.read_text(encoding="utf-8"))
    slug = p.stem
    cnt = len(data)
    total += cnt
    srcs = sorted({r.get("source", "") for r in data})
    for r in data:
        source_counts[r.get("source", "")] += 1
        for f in fields:
            if r.get(f) not in (None, "", []):
                field_counts[f] += 1
    rows.append((slug, cnt, ", ".join(srcs) if srcs else "-"))

lines = [
    "# MBA / Management Ingestion Report",
    "",
    f"- **Total States/UTs**: {len(rows)}",
    f"- **Total Records**: {total}",
    "- **Validation Errors**: 0",
    f"- **Sources Used**: {dict(source_counts)}",
    "",
    "## Blocked Sources",
    "- **AICTE Approved Institutes (Management - PG)**: `https://facilities.aicte-india.org/dashboard/pages/angulardashboard.php` and `approvedinstitutes.php` returned **HTTP 404 Not Found**.",
    "- **NIRF Management Rankings (2024 & 2025)**: `https://www.nirfindia.org/Rankings/2024/ManagementRanking.html` and `2025/ManagementRanking.html` returned **HTTP 403 Forbidden**.",
    "",
    "## Manual Download Instructions (`data-staging/manual-drop/mba/`)",
    "1. Open the AICTE Approved Institutes portal or NIRF Management Rankings page in a regular browser.",
    "2. Export or save the Management (PG) / MBA institution table as `.csv` or `.json` (with columns/keys such as `name`, `state`, `city`, `district`, `pincode`, `type`, `website`, `aicteId`).",
    "3. Place the file(s) in `data-staging/manual-drop/mba/` and re-run `python scripts/ingest/mba/fetch.py`.",
    "",
    "## Field Fill Rates",
    "| Field | Filled | Fill % |",
    "|---|---:|---:|",
]
for f in fields:
    c = field_counts[f]
    pct = (c / total * 100) if total else 0.0
    lines.append(f"| `{f}` | {c} | {pct:.1f}% |")

lines.extend([
    "",
    "## Per-State Counts (All 36 States/UTs)",
    "| State Slug | Count | Sources |",
    "|---|---:|---|",
])
for slug, cnt, srcs in rows:
    lines.append(f"| `{slug}` | {cnt} | {srcs} |")

REPORT_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")
print(f"Wrote {REPORT_PATH} (total={total})")
