# BBA / BMS / BBM / BBA(Hons) Institution Data Sources

## Verified Reachable Sources

1. **UGC Recognized Colleges Directory**
   - URL: `https://www.ugc.gov.in/colleges`
   - Status: `200 OK` (HTML, ~16.4 MB)
   - Coverage: Nationwide (all 36 Indian States/UTs), includes degree/management/commerce colleges affiliated to Indian universities (many offering BBA/BMS/BBM).
   - Format: HTML table / embedded data.

2. **OpenAlex Institutions API (India)**
   - URL: `https://api.openalex.org/institutions?filter=country_code:IN`
   - Status: `200 OK` (JSON, paginated)
   - Coverage: Indian higher-education institutions with `geo.region` (state), `geo.city`, `homepage_url`, `type`, `ror`.
   - Format: JSON.

3. **Wikipedia API (State Business/Commerce/Degree College Lists)**
   - URL: `https://en.wikipedia.org/w/api.php`
   - Status: `200 OK` (JSON)
   - Coverage: Supplementary state-level lists of business/management/degree colleges.

4. **Manual Drop (`data-staging/manual-drop/bba/`)**
   - Supports `.csv`, `.json`, `.xlsx` files placed manually by the operator (e.g., AICTE Management UG exports, AISHE college directory CSVs, NIRF Management/College CSVs).

## Blocked / Unavailable Sources (Verified)

- **AICTE Approved Institutes Server**: `https://facilities.aicte-india.org/dashboard/pages/php/approvedinstituteserver.php` -> `404 Not Found`
- **NIRF 2024 College Rankings**: `https://www.nirfindia.org/Rankings/2024/CollegeRanking.html` -> `403 Forbidden`
- **NIRF 2024 Management Rankings**: `https://www.nirfindia.org/Rankings/2024/ManagementRanking.html` -> `403 Forbidden`
