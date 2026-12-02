# Law Institutions Ingest Report

- **Total States/UTs:** 36
- **Total Validated Records:** 27
- **Sources Used:** openalex
- **Validation Errors:** 0

## Field Fill Rates

| Field | Filled | Fill % |
|---|---|---|
| `city` | 27 / 27 | 100.0% |
| `district` | 0 / 27 | 0.0% |
| `pincode` | 0 / 27 | 0.0% |
| `type` | 0 / 27 | 0.0% |
| `affiliation` | 0 / 27 | 0.0% |
| `website` | 26 / 27 | 96.3% |
| `establishedYear` | 0 / 27 | 0.0% |
| `coursesOffered` | 27 / 27 | 100.0% |
| `lat` | 27 / 27 | 100.0% |
| `lng` | 27 / 27 | 100.0% |

## Per-State Counts (All 36 States/UTs)

| State / UT | Slug | Count | Sources |
|---|---|---|---|
| Andaman and Nicobar Islands | `andaman-and-nicobar-islands` | 0 | - |
| Andhra Pradesh | `andhra-pradesh` | 1 | openalex |
| Arunachal Pradesh | `arunachal-pradesh` | 0 | - |
| Assam | `assam` | 1 | openalex |
| Bihar | `bihar` | 2 | openalex |
| Chandigarh | `chandigarh` | 0 | - |
| Chhattisgarh | `chhattisgarh` | 1 | openalex |
| Dadra and Nagar Haveli and Daman and Diu | `dadra-and-nagar-haveli-and-daman-and-diu` | 0 | - |
| Delhi | `delhi` | 3 | openalex |
| Goa | `goa` | 0 | - |
| Gujarat | `gujarat` | 2 | openalex |
| Haryana | `haryana` | 0 | - |
| Himachal Pradesh | `himachal-pradesh` | 1 | openalex |
| Jammu and Kashmir | `jammu-and-kashmir` | 0 | - |
| Jharkhand | `jharkhand` | 1 | openalex |
| Karnataka | `karnataka` | 2 | openalex |
| Kerala | `kerala` | 0 | - |
| Ladakh | `ladakh` | 0 | - |
| Lakshadweep | `lakshadweep` | 0 | - |
| Madhya Pradesh | `madhya-pradesh` | 1 | openalex |
| Maharashtra | `maharashtra` | 2 | openalex |
| Manipur | `manipur` | 0 | - |
| Meghalaya | `meghalaya` | 1 | openalex |
| Mizoram | `mizoram` | 0 | - |
| Nagaland | `nagaland` | 0 | - |
| Odisha | `odisha` | 2 | openalex |
| Puducherry | `puducherry` | 0 | - |
| Punjab | `punjab` | 2 | openalex |
| Rajasthan | `rajasthan` | 1 | openalex |
| Sikkim | `sikkim` | 0 | - |
| Tamil Nadu | `tamil-nadu` | 1 | openalex |
| Telangana | `telangana` | 1 | openalex |
| Tripura | `tripura` | 0 | - |
| Uttar Pradesh | `uttar-pradesh` | 2 | openalex |
| Uttarakhand | `uttarakhand` | 0 | - |
| West Bengal | `west-bengal` | 0 | - |

## Blocked / JS-Gated Sources & Manual-Drop Instructions

1. **Bar Council of India (BCI) — Approved Law Colleges** (`https://www.barcouncilofindia.org/info/approved-law-colleges`):
   - Returns a 661-byte JS/bot-protection shell to automated requests.
   - **Manual-drop:** Download/export the approved law colleges list as `.csv` or `.json` and place it in `data-staging/manual-drop/law/`, then re-run `python scripts/ingest/law/fetch.py`.
2. **NIRF India Rankings — Law (2024 / 2025)** (`https://www.nirfindia.org/Rankings/2025/LawRanking.html`):
   - Returns `403 Forbidden` to automated requests.
   - **Manual-drop:** Save the NIRF Law ranking table as `.csv` or `.json` in `data-staging/manual-drop/law/` and re-run `python scripts/ingest/law/fetch.py`.
