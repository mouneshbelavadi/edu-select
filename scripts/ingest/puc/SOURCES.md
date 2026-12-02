# PUC / +2 (Class 11–12) Data Sources

> **Rule**: Karnataka PU is **SKIPPED** per project policy (`karnataka` is recorded as skipped).

## Verified Sources & Status

| Source | URL | Status | Format / Notes |
| --- | --- | --- | --- |
| **UDISE+ Main** | `https://udiseplus.gov.in/` | HTTP 200 | Portal landing page; no public unauthenticated bulk CSV/JSON API. |
| **UDISE+ Know Your School (KYS)** | `https://kys.udiseplus.gov.in/` | HTTP 200 (SPA) | Client-rendered SPA (186 KB shell); school search requires interactive session/captcha, no public unauthenticated bulk endpoint. |
| **UDISE+ SRC** | `https://src.udiseplus.gov.in/` | DNS Error (`getaddrinfo failed`) | Hostname unreachable. |
| **data.gov.in** | `https://data.gov.in/` | HTTP 200 | Portal HTML; dataset downloads require API key or manual CSV download. |
| **BIEAP (Andhra Pradesh)** | `https://bieap.apcfss.in/` | HTTP 200 | Portal HTML (2 KB); no direct unauthenticated JSON/CSV college list. |
| **MSBSHSE (Maharashtra)** | `https://mahahsscboard.in/` | HTTP 200 | Portal HTML (1 KB); no direct unauthenticated JSON/CSV college list. |
| **TSBIE (Telangana)** | `https://tsbie.cgg.gov.in/` | DNS Error (`getaddrinfo failed`) | Hostname unreachable. |
| **Kerala DHSE** | `https://dhsekerala.gov.in/` | DNS Error (`getaddrinfo failed`) | Hostname unreachable. |
| **Wikipedia MediaWiki API** | `https://en.wikipedia.org/w/api.php` | HTTP 200 (JSON) | Public, unauthenticated JSON API. Used for `Category:Junior_colleges_in_India` (and state subcategories) and `Category:High_schools_and_secondary_schools_in_India_by_state_or_union_territory` (filtered to higher secondary / +2 / junior college / senior secondary schools). |
| **Manual Drop** | `data-staging/manual-drop/puc/` | Local | Supports `.csv`, `.json`, or `.jsonl` files dropped by the user (e.g., UDISE+ state exports or state board +2 college lists). |
