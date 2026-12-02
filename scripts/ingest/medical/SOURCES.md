# Medical Ingestion Sources

Verified on 2026-12-02 (max 1 req/sec per domain, no captcha/login bypass).

| Source | URL | Status | Format | Notes |
|---|---|---|---|---|
| NMC MBBS List | `https://www.nmc.org.in/information-desk/for-students-to-study-in-india/list-of-college-teaching-mbbs/` | 404 Not Found | HTML | Endpoint moved/removed; manual export recommended for `data-staging/manual-drop/medical/`. |
| DCI Dental List | `https://dciindia.gov.in/CollegeSearch.aspx` | SSL Error (`CERTIFICATE_VERIFY_FAILED`) | ASPX | Missing intermediate cert in local trust store; manual export recommended for `data-staging/manual-drop/medical/`. |
| NCISM (AYUSH) | `https://ncismindia.org/` | 200 OK | HTML | Portal reachable; college directory requires interactive/JS navigation. |
| NCH (Homeopathy) | `https://nch.org.in/` | 200 OK | HTML | Portal reachable; college directory requires interactive/JS navigation. |
| NIRF Medical/Dental/Pharmacy | `https://www.nirfindia.org/Rankings/2024/MedicalRanking.html` (and Dental/Pharmacy) | 403 Forbidden | HTML | Blocked by WAF/bot protection; manual download recommended for `data-staging/manual-drop/medical/`. |
| Wikipedia State Lists | `https://en.wikipedia.org/w/api.php?action=parse&page=List_of_medical_colleges_in_India&format=json` | 200 OK | JSON/HTML | Structured state-wise tables of medical colleges in India. |
| OpenAlex Institutions | `https://api.openalex.org/institutions?filter=country_code:IN,type:education` | 200 OK | JSON | Open API for Indian educational/medical institutions (usable for enrichment/cross-check). |

## Manual Drop Support
Place any manually downloaded CSV/XLSX/JSON files from NMC, DCI, NCISM, NCH, or NIRF into `data-staging/manual-drop/medical/`.
`fetch.py` will automatically ingest and normalize them alongside automated sources.
