# Medical Colleges Ingestion Report

Generated: 2026-12-02
Pipeline: `scripts/ingest/medical/fetch.py`
Validation: `validate_staged_file` passed for all 36 states/UTs (**0 errors**).

## Summary
- **Total States/UTs**: 36
- **Total Records**: 641
- **Primary Source Used**: Wikipedia (`List_of_medical_colleges_in_India` via MediaWiki Parse API)
- **Manual Drop**: `data-staging/manual-drop/medical/` (0 files present during this run)

## Field Fill Rates
| Field | Filled | Percentage |
|---|---|---|
| `name` | 641 / 641 | 100.0% |
| `state` / `stateSlug` | 641 / 641 | 100.0% |
| `city` | 641 / 641 | 100.0% |
| `affiliation` | 641 / 641 | 100.0% |
| `type` | 629 / 641 | 98.1% |
| `established` | 0 / 641 | 0.0% |
| `website` | 0 / 641 | 0.0% |
| `pincode` | 0 / 641 | 0.0% |

## Per-State Counts (All 36 States/UTs)
| State / UT (`stateSlug`) | Count |
|---|---:|
| `andaman-and-nicobar-islands` | 1 |
| `andhra-pradesh` | 35 |
| `arunachal-pradesh` | 1 |
| `assam` | 18 |
| `bihar` | 23 |
| `chandigarh` | 2 |
| `chhattisgarh` | 14 |
| `dadra-and-nagar-haveli-and-daman-and-diu` | 1 |
| `delhi` | 14 |
| `goa` | 1 |
| `gujarat` | 30 |
| `haryana` | 17 |
| `himachal-pradesh` | 8 |
| `jammu-and-kashmir` | 5 |
| `jharkhand` | 11 |
| `karnataka` | 75 |
| `kerala` | 0 |
| `ladakh` | 0 |
| `lakshadweep` | 0 |
| `madhya-pradesh` | 29 |
| `maharashtra` | 54 |
| `manipur` | 4 |
| `meghalaya` | 3 |
| `mizoram` | 1 |
| `nagaland` | 1 |
| `odisha` | 21 |
| `puducherry` | 9 |
| `punjab` | 11 |
| `rajasthan` | 27 |
| `sikkim` | 1 |
| `tamil-nadu` | 64 |
| `telangana` | 26 |
| `tripura` | 3 |
| `uttar-pradesh` | 74 |
| `uttarakhand` | 9 |
| `west-bengal` | 48 |

## Blocked / Unavailable Sources
- **NMC MBBS List** (`https://www.nmc.org.in/information-desk/for-students-to-study-in-india/list-of-college-teaching-mbbs/`): `404 Not Found`.
- **DCI Dental List** (`https://dciindia.gov.in/CollegeSearch.aspx`): `SSL: CERTIFICATE_VERIFY_FAILED`.
- **NIRF Medical/Dental/Pharmacy** (`https://www.nirfindia.org/Rankings/2024/MedicalRanking.html`, Dental, Pharmacy): `403 Forbidden`.
- **NCISM / NCH** (`https://ncismindia.org/`, `https://nch.org.in/`): `200 OK` on landing page, but college directories require interactive/JS navigation.

## Manual Download Instructions (`data-staging/manual-drop/medical/`)
1. Download official college lists (CSV or JSON) from:
   - NMC: `https://www.nmc.org.in/` (MBBS colleges)
   - DCI: `https://dciindia.gov.in/CollegeSearch.aspx` (Dental colleges)
   - NCISM / NCH: `https://ncismindia.org/` and `https://nch.org.in/` (AYUSH/Homeopathy colleges)
   - NIRF: `https://www.nirfindia.org/` (Medical/Dental/Pharmacy rankings)
2. Place the `.csv` or `.json` files into `data-staging/manual-drop/medical/`.
3. Re-run `python scripts/ingest/medical/fetch.py` to merge, deduplicate, normalize, and validate them into `data-staging/medical/normalized/`.
