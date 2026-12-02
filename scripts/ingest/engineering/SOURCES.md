# Engineering Data Sources

Verified on 2026-12-02 using `ThrottledHttpClient` (1 req/sec per domain, descriptive User-Agent).

## Accessible Sources

1. **OpenAlex Institutions API** (`https://api.openalex.org/institutions?filter=country_code:IN&per-page=200&cursor=*`)
   - **Status**: 200 OK (JSON)
   - **Coverage**: Indian higher-education & research institutions with `display_name`, `geo` (`city`, `region`, `country_code`), `homepage_url`, `type`, `ror`, `ids`.
   - **Filtering**: Filter for engineering/technology institutions (keywords: `engineering`, `technology`, `institute of technology`, `polytechnic`, `iit`, `nit`, `iiit`, `bits`, `college of engineering`, etc.) and map `geo.region` to canonical Indian states/UTs.

2. **Wikipedia API (State Engineering Categories)** (`https://en.wikipedia.org/w/api.php?action=query&list=categorymembers&cmtitle=Category:Engineering_colleges_in_India_by_state_or_union_territory&cmlimit=500&format=json`)
   - **Status**: 200 OK (JSON)
   - **Coverage**: Subcategories per state/UT (e.g., `Category:Engineering colleges in Maharashtra`, `Category:Engineering colleges in Tamil Nadu`, etc.) listing individual engineering college articles.

## Blocked / Inaccessible Sources (Require Manual Drop)

1. **AICTE Approved Institutes Dashboard & API**
   - `https://facilities.aicte-india.org/dashboard/pages/dashboardaicte.php` — **Failed / Timeout / Blocked** (`ThrottledHttpClient.get` returned `None`).
   - `https://facilities.aicte-india.org/dashboard/pages/php/approvedinstituteserver.php` — **Failed / Timeout / Blocked** (`ThrottledHttpClient.get` returned `None`).
   - **Workaround**: Export CSV/Excel manually from AICTE Dashboard in a browser and place in `data-staging/manual-drop/engineering/`.

2. **NIRF Engineering Rankings (2024 / 2025)**
   - `https://www.nirfindia.org/Rankings/2024/EngineeringRanking.html` — **Failed / Blocked** (`ThrottledHttpClient.get` returned `None`).
   - `https://www.nirfindia.org/Rankings/2025/EngineeringRanking.html` — **Failed / Blocked** (`ThrottledHttpClient.get` returned `None`).
   - **Workaround**: Download NIRF Engineering Ranking HTML/CSV manually in a browser and place in `data-staging/manual-drop/engineering/`.
