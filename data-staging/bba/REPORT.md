# BBA / BMS / BBM / BBA(Hons) Ingestion Report

- **Generated at**: 2026-12-02T15:50:02.027178+00:00
- **Total normalized records**: 3026
- **Validation errors**: 0
- **Sources used**: UGC Colleges Directory (`https://www.ugc.gov.in/colleges`), OpenAlex (`https://api.openalex.org/institutions?filter=country_code:IN`), Manual Drop (`data-staging/manual-drop/bba/`)
- **Blocked / Unavailable sources**: AICTE Approved Institutes (`404 Not Found`), NIRF 2024 College & Management (`403 Forbidden`)

## Field Coverage

| Field | Filled | % |
| --- | ---: | ---: |
| `city` | 1186 | 39.2% |
| `district` | 1161 | 38.4% |
| `pincode` | 41 | 1.4% |
| `type` | 2993 | 98.9% |
| `affiliation` | 3001 | 99.2% |
| `website` | 25 | 0.8% |
| `established` | 0 | 0.0% |

## Per-State Counts (All 36 States/UTs)

| State / UT | Slug | Count |
| --- | --- | ---: |
| Andhra Pradesh | `andhra-pradesh` | 152 |
| Arunachal Pradesh | `arunachal-pradesh` | 1 |
| Assam | `assam` | 22 |
| Bihar | `bihar` | 17 |
| Chhattisgarh | `chhattisgarh` | 30 |
| Goa | `goa` | 21 |
| Gujarat | `gujarat` | 236 |
| Haryana | `haryana` | 11 |
| Himachal Pradesh | `himachal-pradesh` | 10 |
| Jharkhand | `jharkhand` | 10 |
| Karnataka | `karnataka` | 292 |
| Kerala | `kerala` | 57 |
| Madhya Pradesh | `madhya-pradesh` | 85 |
| Maharashtra | `maharashtra` | 685 |
| Manipur | `manipur` | 2 |
| Meghalaya | `meghalaya` | 1 |
| Mizoram | `mizoram` | 0 |
| Nagaland | `nagaland` | 1 |
| Odisha | `odisha` | 67 |
| Punjab | `punjab` | 12 |
| Rajasthan | `rajasthan` | 10 |
| Sikkim | `sikkim` | 1 |
| Tamil Nadu | `tamil-nadu` | 237 |
| Telangana | `telangana` | 103 |
| Tripura | `tripura` | 3 |
| Uttar Pradesh | `uttar-pradesh` | 859 |
| Uttarakhand | `uttarakhand` | 24 |
| West Bengal | `west-bengal` | 34 |
| Andaman and Nicobar Islands | `andaman-and-nicobar-islands` | 0 |
| Chandigarh | `chandigarh` | 1 |
| Dadra and Nagar Haveli and Daman and Diu | `dadra-and-nagar-haveli-and-daman-and-diu` | 0 |
| Delhi | `delhi` | 14 |
| Jammu and Kashmir | `jammu-and-kashmir` | 22 |
| Ladakh | `ladakh` | 0 |
| Lakshadweep | `lakshadweep` | 0 |
| Puducherry | `puducherry` | 6 |

## Manual-Download Instructions (`data-staging/manual-drop/bba/`)

If you want to supplement with AICTE Management UG or NIRF Management/College exports:
1. Download the CSV/JSON export from AICTE (`facilities.aicte-india.org`) or NIRF (`nirfindia.org`) in a browser.
2. Place the `.csv` or `.json` file(s) inside `data-staging/manual-drop/bba/` with columns `name`, `state`, and optional `city`, `district`, `pincode`, `type`, `affiliation`, `website`, `established`.
3. Re-run `python scripts/ingest/bba/fetch.py`.
