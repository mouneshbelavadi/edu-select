# MBA / Management Data Sources

Verified on 2026-12-02 (UTC).

## 1. Automated Live Sources (200 OK)

### OpenAlex Institutions API
- **URL**: `https://api.openalex.org/institutions?filter=country_code:IN&search=<query>&per-page=200`
- **Format**: JSON (`results[]` with `display_name`, `geo.city`, `geo.region`, `geo.latitude`, `geo.longitude`, `homepage_url`, `type`, `ids`)
- **Status**: **200 OK** (rate-limited to <= 1 req/sec via `ThrottledHttpClient`).
- **Notes**: Queries such as `management`, `business school`, `institute of management`, `mba` return Indian management/business institutions with `geo.region` (state) and `geo.city` metadata.

### Wikipedia MediaWiki API (Business Schools in India)
- **URL**: `https://en.wikipedia.org/w/api.php?action=query&list=categorymembers&cmtitle=Category:Business_schools_in_India&cmlimit=500&format=json`
- **State-specific subcategories**: `Category:Business_schools_in_<State>` (traversed via `cmtype=subcat` and `cmtype=page`).
- **Format**: JSON (`query.categorymembers[]` + `prop=extracts|coordinates|info` or page categories).
- **Status**: **200 OK** (rate-limited to <= 1 req/sec via `ThrottledHttpClient`).
- **Notes**: Provides state-categorized business schools and management institutes across Indian states and UTs.

## 2. Blocked / Unavailable Official Sources

### AICTE Approved Institutes (Management - PG)
- **URLs tested**:
  - `https://facilities.aicte-india.org/dashboard/pages/angulardashboard.php` -> **HTTP 404 Not Found**
  - `https://facilities.aicte-india.org/dashboard/pages/php/approvedinstitutes.php?method=getApprovedInstitutes&program=Management&level=PG&year=2024-2025` -> **HTTP 404 Not Found**
- **Status**: **Blocked / 404** (legacy dashboard endpoints removed or moved).
- **Workaround**: Export approved Management (PG) institute list from the AICTE portal manually and place it in `data-staging/manual-drop/mba/`.

### NIRF Management Rankings
- **URLs tested**:
  - `https://www.nirfindia.org/Rankings/2024/ManagementRanking.html` -> **HTTP 403 Forbidden**
  - `https://www.nirfindia.org/Rankings/2025/ManagementRanking.html` -> **HTTP 403 Forbidden**
- **Status**: **Blocked / 403 Forbidden** (WAF/bot protection).
- **Workaround**: Download NIRF Management ranking table (CSV/JSON/HTML) manually in a browser and place it in `data-staging/manual-drop/mba/`.

## 3. Manual Drop Support
- Directory: `data-staging/manual-drop/mba/`
- Supported formats: `.csv`, `.json` (list or `{"items": [...]}`).
- Any records placed here are ingested first and deduplicated with automated sources by `(normalized_name, stateSlug)`.
