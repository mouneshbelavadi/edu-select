# Architecture Institutions — Verified Data Sources

Last verified: 2026-12-02

## 1. Council of Architecture (COA / eCOA) — Primary Official Source
- **COA Portal**: `https://www.coa.gov.in/architectural_institutions.php?lang=1&level=1&sublinkid=924&lid=793` — **HTTP 200** (40.6 KB). Lists official links to eCOA approved institution tables.
- **eCOA Approved Institutions 2026-27 (UG / B.Arch)**: `https://ecoa.in/academic/public/Approved-Institution-UG-2026` — **HTTP 200** (~1.13 MB, 341 table rows). Contains institution code, name, address/state/district/pincode, intake, website/email/phone where listed.
- **eCOA Approved Institutions 2026-27 (PG / M.Arch)**: `https://ecoa.in/academic/public/Approved-Institution-PG-2026` — **HTTP 200** (~405 KB, 131 table rows). Used to merge/enrich PG courses and add PG-only institutions.
- **COA Diploma Institutions 2026-27 (PDF)**: `https://coa.gov.in/images/list_of_approved_diploma_institution_2026_27.pdf` — **Available** (PDF).

## 2. Wikipedia — Secondary / Cross-reference
- **List of architecture schools in India**: `https://en.wikipedia.org/wiki/List_of_architecture_schools_in_India` — **HTTP 200** (~294 KB). Useful for cross-referencing major institutions (SPAs, NITs, IITs) if needed.

## 3. OpenAlex API — Enrichment / Metadata
- **OpenAlex Institutions API**: `https://api.openalex.org/institutions?filter=country_code:IN&per-page=5` — **HTTP 200** (JSON). Available for ROR/OpenAlex metadata enrichment if needed.

## 4. Blocked / Unavailable Sources
- **NIRF Architecture Rankings 2024**: `https://www.nirfindia.org/Rankings/2024/ArchitectureRanking.html` — **HTTP 403 Forbidden** (bot/WAF block).
- **NIRF Architecture Rankings 2025**: `https://www.nirfindia.org/Rankings/2025/ArchitectureRanking.html` — **HTTP 403 Forbidden** (bot/WAF block).
- **AICTE Approved Institutions Dashboard**: `https://facilities.aicte-india.org/dashboard/pages/angulardashboard.php#!/approved` — **HTTP 404 Not Found**.

## 5. Manual Drop Support
- `data-staging/manual-drop/architecture/` is checked first for any manually placed `.json`, `.csv`, or `.html` files (e.g., exported NIRF Architecture rankings or AICTE CSVs). Currently not present.
