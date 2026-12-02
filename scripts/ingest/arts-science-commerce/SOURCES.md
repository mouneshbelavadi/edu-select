# Arts, Science & Commerce — Official Data Sources

Last verified: 2026-12-02

| Source | URL | Format | Status | Notes |
|---|---|---|---|---|
| **UGC 2(f)/12(B) Recognised Colleges** | `https://www.ugc.gov.in/colleges` | HTML (`<table id="tbl">`, ~16.3 MB) | **200 OK** | Primary automated source. Contains ~14,996 recognised colleges with Name, Affiliated University, Address, District, State, and 2(f)/12(B) status. |
| **AISHE Portal** | `https://aishe.gov.in/` | HTML / Portal | **200 OK (Portal)** | No direct unauthenticated bulk CSV/JSON endpoint; directory requires interactive/session-based export. Suitable for `manual-drop/arts-science-commerce/`. |
| **NIRF India Rankings (Colleges)** | `https://www.nirfindia.org/Rankings/2024/CollegeRanking.html` / `2025/CollegeRanking.html` | HTML | **403 Forbidden** | Blocked by WAF/bot protection on automated requests. Can be saved manually to `data-staging/manual-drop/arts-science-commerce/`. |
| **OpenAlex Institutions API** | `https://api.openalex.org/institutions?filter=country_code:IN,type:education` | JSON | **200 OK** | Secondary/enrichment source for Indian higher-education institutions; lacks fine-grained state/district/affiliation fields for many degree colleges compared to UGC. |
