# MBA / Management Ingestion Report

- **Total States/UTs**: 36
- **Total Records**: 180
- **Validation Errors**: 0
- **Sources Used**: {'openalex': 180}

## Blocked Sources
- **AICTE Approved Institutes (Management - PG)**: `https://facilities.aicte-india.org/dashboard/pages/angulardashboard.php` and `approvedinstitutes.php` returned **HTTP 404 Not Found**.
- **NIRF Management Rankings (2024 & 2025)**: `https://www.nirfindia.org/Rankings/2024/ManagementRanking.html` and `2025/ManagementRanking.html` returned **HTTP 403 Forbidden**.

## Manual Download Instructions (`data-staging/manual-drop/mba/`)
1. Open the AICTE Approved Institutes portal or NIRF Management Rankings page in a regular browser.
2. Export or save the Management (PG) / MBA institution table as `.csv` or `.json` (with columns/keys such as `name`, `state`, `city`, `district`, `pincode`, `type`, `website`, `aicteId`).
3. Place the file(s) in `data-staging/manual-drop/mba/` and re-run `python scripts/ingest/mba/fetch.py`.

## Field Fill Rates
| Field | Filled | Fill % |
|---|---:|---:|
| `city` | 180 | 100.0% |
| `district` | 0 | 0.0% |
| `pincode` | 0 | 0.0% |
| `type` | 11 | 6.1% |
| `affiliation` | 0 | 0.0% |
| `website` | 179 | 99.4% |
| `email` | 0 | 0.0% |
| `phone` | 0 | 0.0% |
| `establishedYear` | 0 | 0.0% |
| `coursesOffered` | 180 | 100.0% |
| `aicteId` | 0 | 0.0% |
| `lat` | 180 | 100.0% |
| `lng` | 180 | 100.0% |

## Per-State Counts (All 36 States/UTs)
| State Slug | Count | Sources |
|---|---:|---|
| `andaman-and-nicobar-islands` | 0 | - |
| `andhra-pradesh` | 5 | openalex |
| `arunachal-pradesh` | 0 | - |
| `assam` | 0 | - |
| `bihar` | 5 | openalex |
| `chandigarh` | 1 | openalex |
| `chhattisgarh` | 2 | openalex |
| `dadra-and-nagar-haveli-and-daman-and-diu` | 0 | - |
| `delhi` | 18 | openalex |
| `goa` | 0 | - |
| `gujarat` | 8 | openalex |
| `haryana` | 9 | openalex |
| `himachal-pradesh` | 1 | openalex |
| `jammu-and-kashmir` | 1 | openalex |
| `jharkhand` | 4 | openalex |
| `karnataka` | 19 | openalex |
| `kerala` | 9 | openalex |
| `ladakh` | 0 | - |
| `lakshadweep` | 0 | - |
| `madhya-pradesh` | 5 | openalex |
| `maharashtra` | 24 | openalex |
| `manipur` | 0 | - |
| `meghalaya` | 2 | openalex |
| `mizoram` | 0 | - |
| `nagaland` | 0 | - |
| `odisha` | 8 | openalex |
| `puducherry` | 0 | - |
| `punjab` | 3 | openalex |
| `rajasthan` | 3 | openalex |
| `sikkim` | 1 | openalex |
| `tamil-nadu` | 9 | openalex |
| `telangana` | 10 | openalex |
| `tripura` | 0 | - |
| `uttar-pradesh` | 19 | openalex |
| `uttarakhand` | 3 | openalex |
| `west-bengal` | 11 | openalex |
