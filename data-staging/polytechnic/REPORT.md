# Polytechnic Ingest Report

**Sources Used:** Wikidata SPARQL (Q1371037), OpenAlex Institutions API
**Blocked / Unavailable Sources:** AICTE Approved Institutes PHP endpoint (404 Not Found), Wikipedia Category:Polytechnics_in_India (0 members)

## Per-State Counts (All 36 States/UTs)

| State / UT | Slug | Count |
|---|---|---:|
| Andhra Pradesh | andhra-pradesh | 2 |
| Arunachal Pradesh | arunachal-pradesh | 1 |
| Assam | assam | 2 |
| Bihar | bihar | 2 |
| Chhattisgarh | chhattisgarh | 2 |
| Goa | goa | 3 |
| Gujarat | gujarat | 8 |
| Haryana | haryana | 1 |
| Himachal Pradesh | himachal-pradesh | 2 |
| Jharkhand | jharkhand | 3 |
| Karnataka | karnataka | 2 |
| Kerala | kerala | 75 |
| Madhya Pradesh | madhya-pradesh | 2 |
| Maharashtra | maharashtra | 10 |
| Manipur | manipur | 2 |
| Meghalaya | meghalaya | 1 |
| Mizoram | mizoram | 1 |
| Nagaland | nagaland | 0 |
| Odisha | odisha | 3 |
| Punjab | punjab | 3 |
| Rajasthan | rajasthan | 1 |
| Sikkim | sikkim | 0 |
| Tamil Nadu | tamil-nadu | 5 |
| Telangana | telangana | 3 |
| Tripura | tripura | 1 |
| Uttar Pradesh | uttar-pradesh | 4 |
| Uttarakhand | uttarakhand | 2 |
| West Bengal | west-bengal | 23 |
| Andaman and Nicobar Islands | andaman-and-nicobar-islands | 0 |
| Chandigarh | chandigarh | 0 |
| Dadra and Nagar Haveli and Daman and Diu | dadra-and-nagar-haveli-and-daman-and-diu | 0 |
| Delhi | delhi | 0 |
| Jammu and Kashmir | jammu-and-kashmir | 2 |
| Ladakh | ladakh | 0 |
| Lakshadweep | lakshadweep | 0 |
| Puducherry | puducherry | 1 |
| **Total** | **36 states/UTs** | **167** |

## Field Fill Rates

| Field | Filled | Fill % |
|---|---:|---:|
| city | 167 | 100.0% |
| district | 0 | 0.0% |
| pincode | 0 | 0.0% |
| type | 0 | 0.0% |
| website | 156 | 93.4% |
| establishedYear | 135 | 80.8% |
| lat | 135 | 80.8% |
| lng | 135 | 80.8% |

## Manual Download Instructions (data-staging/manual-drop/polytechnic/)

1. Visit the AICTE Approved Institutes portal (https://facilities.aicte-india.org/dashboard/pages/angulardashboard.php#!/approved).
2. Filter by Program = Diploma / Level = Diploma and export as CSV or JSON.
3. Place the exported file(s) into data-staging/manual-drop/polytechnic/ (with name and state columns/keys).
4. Re-run python scripts/ingest/polytechnic/fetch.py to merge and normalize.
