# Architecture Institutions Ingestion Report

- **Total normalized institutions**: 339
- **States/UTs covered**: 27 / 36 (all 36 state/UT files generated)
- **Primary Source**: Council of Architecture (`ecoa.in` Approved Institutions 2026-27 UG + PG)
- **Validation**: All 27 non-empty state/UT files passed `validate_staged_file` with 0 errors (9 states/UTs have 0 COA-approved architecture institutions).

## Field Completeness (%)

| Field | Filled % |
|---|---|
| `city` | 100.0% |
| `pincode` | 100.0% |
| `phone` | 99.7% |
| `email` | 100.0% |
| `website` | 86.4% |
| `establishedYear` | 100.0% |
| `affiliatingUniversity` | 0.0% |
| `courses` | 0.0% |

## Per-State Counts (All 36 States/UTs)

| State / UT | Slug | Count |
|---|---|---|
| andhra-pradesh | `andhra-pradesh.json` | 7 |
| arunachal-pradesh | `arunachal-pradesh.json` | 0 |
| assam | `assam.json` | 2 |
| bihar | `bihar.json` | 2 |
| chhattisgarh | `chhattisgarh.json` | 2 |
| goa | `goa.json` | 1 |
| gujarat | `gujarat.json` | 20 |
| haryana | `haryana.json` | 15 |
| himachal-pradesh | `himachal-pradesh.json` | 2 |
| jharkhand | `jharkhand.json` | 1 |
| karnataka | `karnataka.json` | 35 |
| kerala | `kerala.json` | 28 |
| madhya-pradesh | `madhya-pradesh.json` | 12 |
| maharashtra | `maharashtra.json` | 73 |
| manipur | `manipur.json` | 0 |
| meghalaya | `meghalaya.json` | 2 |
| mizoram | `mizoram.json` | 1 |
| nagaland | `nagaland.json` | 0 |
| odisha | `odisha.json` | 7 |
| punjab | `punjab.json` | 13 |
| rajasthan | `rajasthan.json` | 10 |
| sikkim | `sikkim.json` | 0 |
| tamil-nadu | `tamil-nadu.json` | 50 |
| telangana | `telangana.json` | 14 |
| tripura | `tripura.json` | 0 |
| uttar-pradesh | `uttar-pradesh.json` | 18 |
| uttarakhand | `uttarakhand.json` | 3 |
| west-bengal | `west-bengal.json` | 8 |
| andaman-and-nicobar-islands | `andaman-and-nicobar-islands.json` | 0 |
| chandigarh | `chandigarh.json` | 1 |
| dadra-and-nagar-haveli-and-daman-and-diu | `dadra-and-nagar-haveli-and-daman-and-diu.json` | 0 |
| delhi | `delhi.json` | 7 |
| jammu-and-kashmir | `jammu-and-kashmir.json` | 4 |
| ladakh | `ladakh.json` | 0 |
| lakshadweep | `lakshadweep.json` | 0 |
| puducherry | `puducherry.json` | 1 |

## Blocked / Unavailable Sources
- `https://www.nirfindia.org/Rankings/2024/ArchitectureRanking.html` — HTTP 403 Forbidden
- `https://www.nirfindia.org/Rankings/2025/ArchitectureRanking.html` — HTTP 403 Forbidden
- `https://facilities.aicte-india.org/dashboard/pages/angulardashboard.php#!/approved` — HTTP 404 Not Found

## Manual Download Instructions (`data-staging/manual-drop/architecture/`)
To enrich with NIRF Architecture rankings or AICTE data:
1. Open `https://www.nirfindia.org/Rankings/2025/ArchitectureRanking.html` in a browser and export/save the table as `.csv` or `.json`.
2. Place the file(s) in `data-staging/manual-drop/architecture/`.
3. Re-run `python scripts/ingest/architecture/fetch.py`.
