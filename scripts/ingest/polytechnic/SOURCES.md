# Polytechnic Data Sources

| Source | URL | Format | Status | Notes |
|---|---|---|---|---|
| AICTE Approved Institutes (Diploma) | `https://facilities.aicte-india.org/dashboard/pages/php/approvedinstitutes.php?method=fetchdata&year=2024-2025&program=Diploma&level=Diploma` | JSON | **404 Not Found** | Endpoint retired/changed; requires manual export from AICTE dashboard |
| Wikidata SPARQL (Polytechnics in India) | `https://query.wikidata.org/sparql` | JSON (SPARQL) | **200 OK** | `wdt:P17 wd:Q668; wdt:P31/wdt:P279* wd:Q1371037` (~169 institutions with state, city, coords, website) |
| OpenAlex Institutions API | `https://api.openalex.org/institutions?filter=country_code:IN&search=polytechnic` | JSON | **200 OK** | 8 polytechnic institutions with geo & homepage |
| Wikipedia Category:Polytechnics_in_India | `https://en.wikipedia.org/w/api.php?action=query&list=categorymembers&cmtitle=Category:Polytechnics_in_India` | JSON | **200 OK (Empty)** | Category has 0 direct members |
| Manual Drop | `data-staging/manual-drop/polytechnic/` | CSV / JSON | Optional | Place AICTE Diploma or State DTE exports here |
