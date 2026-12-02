# Law Institutions — Official & Public Sources

Last verified: 2026-12-02

## Accessible Automated Sources

1. **Wikipedia — List of law schools in India**
   - URL: `https://en.wikipedia.org/wiki/List_of_law_schools_in_India`
   - Status: `200 OK` (`text/html; charset=UTF-8`, ~244 KB)
   - Format: HTML tables organized by State / Union Territory, plus National Law Universities and Central Universities.
   - Notes: Provides institution name, city/location, state, and often affiliation/type.

2. **Wikipedia — National Law Universities**
   - URL: `https://en.wikipedia.org/wiki/National_Law_Universities`
   - Status: `200 OK` (`text/html; charset=UTF-8`, ~164 KB)
   - Format: HTML table of all NLUs in India with state, city, established year, and website/notes.

3. **Consortium of National Law Universities (CLAT)**
   - URL: `https://consortiumofnlus.ac.in/`
   - Status: `200 OK` (`text/html; charset=utf-8`, ~13 KB)
   - Format: HTML page listing participating NLUs.

4. **OpenAlex Institutions API**
   - URL: `https://api.openalex.org/institutions?filter=country_code:IN,type:education&search=law&per-page=200`
   - Status: `200 OK` (`application/json`)
   - Format: Paginated JSON with `display_name`, `homepage_url`, `geo` (`city`, `region`, `latitude`, `longitude`), `ids` (`ror`, `wikidata`), etc.
   - Notes: Useful for enriching websites, coordinates, and discovering additional law universities/institutes.

## Blocked / JS-Gated / Manual-Drop Sources

1. **Bar Council of India (BCI) — Approved Law Colleges**
   - URL: `https://www.barcouncilofindia.org/info/approved-law-colleges`
   - Status: `200 OK` (661 bytes — JS/bot-protection shell, no static HTML table)
   - Manual-drop: Export or save the BCI approved law colleges PDF/CSV/HTML into `data-staging/manual-drop/law/`.

2. **NIRF India Rankings — Law (2024 / 2025)**
   - URL: `https://www.nirfindia.org/Rankings/2024/LawRanking.html`, `https://www.nirfindia.org/Rankings/2025/LawRanking.html`
   - Status: `403 Forbidden` (blocks automated HTTP requests)
   - Manual-drop: Save the NIRF Law Ranking HTML/CSV/JSON into `data-staging/manual-drop/law/`.
