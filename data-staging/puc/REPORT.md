# PUC / +2 (Class 11–12) Ingestion Report

- **Category**: `puc`
- **States/UTs Processed**: 35 non-Karnataka states/UTs (`karnataka` **SKIPPED** per project policy)
- **Total Records**: 93
- **Validation Errors**: 0 (verified via `validate_staged_file`)
- **Primary Source Used**: Wikipedia MediaWiki API (`wikipedia-category`)

## Field Completeness (93 records)

| Field | Filled % | Notes |
| --- | --- | --- |
| `id`, `name`, `category`, `state`, `stateSlug`, `source`, `sourceUrl`, `fetchedAt` | 100.0% | All required schema fields populated |
| `city`, `district`, `pincode`, `type`, `affiliation`, `website`, `email`, `phone`, `establishedYear`, `coursesOffered`, `lat`, `lng` | 0.0% | Not available from Wikipedia category listings; enriched when `manual-drop/puc/` files are provided |

## Per-State Counts (35 States/UTs + Karnataka Skipped)

| State / UT | Slug | Count | Source | Status |
| --- | --- | ---: | --- | --- |
| Andhra Pradesh | `andhra-pradesh` | 0 | `wikipedia-category` | OK |
| Arunachal Pradesh | `arunachal-pradesh` | 1 | `wikipedia-category` | OK |
| Assam | `assam` | 5 | `wikipedia-category` | OK |
| Bihar | `bihar` | 1 | `wikipedia-category` | OK |
| Chhattisgarh | `chhattisgarh` | 0 | `wikipedia-category` | OK |
| Goa | `goa` | 1 | `wikipedia-category` | OK |
| Gujarat | `gujarat` | 0 | `wikipedia-category` | OK |
| Haryana | `haryana` | 2 | `wikipedia-category` | OK |
| Himachal Pradesh | `himachal-pradesh` | 0 | `wikipedia-category` | OK |
| Jharkhand | `jharkhand` | 0 | `wikipedia-category` | OK |
| **Karnataka** | `karnataka` | — | — | **SKIPPED** (per rule) |
| Kerala | `kerala` | 22 | `wikipedia-category` | OK |
| Madhya Pradesh | `madhya-pradesh` | 3 | `wikipedia-category` | OK |
| Maharashtra | `maharashtra` | 4 | `wikipedia-category` | OK |
| Manipur | `manipur` | 1 | `wikipedia-category` | OK |
| Meghalaya | `meghalaya` | 1 | `wikipedia-category` | OK |
| Mizoram | `mizoram` | 0 | `wikipedia-category` | OK |
| Nagaland | `nagaland` | 4 | `wikipedia-category` | OK |
| Odisha | `odisha` | 1 | `wikipedia-category` | OK |
| Punjab | `punjab` | 0 | `wikipedia-category` | OK |
| Rajasthan | `rajasthan` | 1 | `wikipedia-category` | OK |
| Sikkim | `sikkim` | 1 | `wikipedia-category` | OK |
| Tamil Nadu | `tamil-nadu` | 23 | `wikipedia-category` | OK |
| Telangana | `telangana` | 0 | `wikipedia-category` | OK |
| Tripura | `tripura` | 0 | `wikipedia-category` | OK |
| Uttar Pradesh | `uttar-pradesh` | 6 | `wikipedia-category` | OK |
| Uttarakhand | `uttarakhand` | 0 | `wikipedia-category` | OK |
| West Bengal | `west-bengal` | 6 | `wikipedia-category` | OK |
| Andaman and Nicobar Islands | `andaman-and-nicobar-islands` | 0 | `wikipedia-category` | OK |
| Chandigarh | `chandigarh` | 1 | `wikipedia-category` | OK |
| Dadra and Nagar Haveli and Daman and Diu | `dadra-and-nagar-haveli-and-daman-and-diu` | 0 | `wikipedia-category` | OK |
| Delhi | `delhi` | 6 | `wikipedia-category` | OK |
| Jammu and Kashmir | `jammu-and-kashmir` | 2 | `wikipedia-category` | OK |
| Ladakh | `ladakh` | 0 | `wikipedia-category` | OK |
| Lakshadweep | `lakshadweep` | 0 | `wikipedia-category` | OK |
| Puducherry | `puducherry` | 1 | `wikipedia-category` | OK |

## Blocked / Unreachable Official Sources

- `https://kys.udiseplus.gov.in/` — Client-rendered SPA; school search requires interactive session/captcha.
- `https://src.udiseplus.gov.in/` — DNS resolution failed (`getaddrinfo failed`).
- `https://tsbie.cgg.gov.in/` — DNS resolution failed (`getaddrinfo failed`).
- `https://dhsekerala.gov.in/` — DNS resolution failed (`getaddrinfo failed`).
- `https://bieap.apcfss.in/` & `https://mahahsscboard.in/` — Portal HTML only; no direct unauthenticated JSON/CSV bulk endpoint.

## Manual-Download Instructions (`data-staging/manual-drop/puc/`)

To enrich or expand coverage beyond Wikipedia:
1. Export state-wise Higher Secondary / +2 (Class 11–12) school/junior college lists from **UDISE+ KYS** (`https://kys.udiseplus.gov.in/`), **data.gov.in**, or state +2 boards (e.g., MSBSHSE, BIEAP, TSBIE, Kerala DHSE).
2. Save the `.csv`, `.json`, or `.jsonl` files into `data-staging/manual-drop/puc/` (do **not** include Karnataka).
3. Re-run `python scripts/ingest/puc/fetch.py` (delete `data-staging/puc/checkpoint.json` first to re-process all states).
