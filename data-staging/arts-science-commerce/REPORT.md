# Arts, Science & Commerce — Ingest Report

- **Total States/UTs**: 36
- **Total Records**: 13188
- **Validation Errors**: 0 (alidate_staged_file passed on all 36 files)
- **Primary Source**: UGC 2(f)/12(B) Recognised Colleges (https://www.ugc.gov.in/colleges)

## Field Fill Rates

| Field | Filled | % |
|---|---|---|
| city | 5317 | 40.3% |
| district | 5317 | 40.3% |
| pincode | 209 | 1.6% |
| affiliation | 13187 | 100.0% |
| type | 0 | 0.0% |
| website | 0 | 0.0% |

## Per-State Counts (All 36 States/UTs)

| State / UT | Slug | Count | Source |
|---|---|---:|---|
| Andaman and Nicobar Islands | andaman-and-nicobar-islands | 2 | UGC 2(f)/12(B) |
| Andhra Pradesh | andhra-pradesh | 563 | UGC 2(f)/12(B) |
| Arunachal Pradesh | arunachal-pradesh | 14 | UGC 2(f)/12(B) |
| Assam | assam | 346 | UGC 2(f)/12(B) |
| Bihar | bihar | 468 | UGC 2(f)/12(B) |
| Chandigarh | chandigarh | 20 | UGC 2(f)/12(B) |
| Chhattisgarh | chhattisgarh | 233 | UGC 2(f)/12(B) |
| Dadra and Nagar Haveli and Daman and Diu | dadra-and-nagar-haveli-and-daman-and-diu | 3 | UGC 2(f)/12(B) |
| Delhi | delhi | 100 | UGC 2(f)/12(B) |
| Goa | goa | 42 | UGC 2(f)/12(B) |
| Gujarat | gujarat | 529 | UGC 2(f)/12(B) |
| Haryana | haryana | 187 | UGC 2(f)/12(B) |
| Himachal Pradesh | himachal-pradesh | 61 | UGC 2(f)/12(B) |
| Jammu and Kashmir | jammu-and-kashmir | 133 | UGC 2(f)/12(B) |
| Jharkhand | jharkhand | 155 | UGC 2(f)/12(B) |
| Karnataka | karnataka | 937 | UGC 2(f)/12(B) |
| Kerala | kerala | 340 | UGC 2(f)/12(B) |
| ladakh | ladakh | 0 | None (0 records) |
| lakshadweep | lakshadweep | 0 | None (0 records) |
| Madhya Pradesh | madhya-pradesh | 438 | UGC 2(f)/12(B) |
| Maharashtra | maharashtra | 1716 | UGC 2(f)/12(B) |
| Manipur | manipur | 78 | UGC 2(f)/12(B) |
| Meghalaya | meghalaya | 44 | UGC 2(f)/12(B) |
| Mizoram | mizoram | 29 | UGC 2(f)/12(B) |
| Nagaland | nagaland | 52 | UGC 2(f)/12(B) |
| Odisha | odisha | 518 | UGC 2(f)/12(B) |
| Puducherry | puducherry | 41 | UGC 2(f)/12(B) |
| Punjab | punjab | 250 | UGC 2(f)/12(B) |
| Rajasthan | rajasthan | 369 | UGC 2(f)/12(B) |
| Sikkim | sikkim | 10 | UGC 2(f)/12(B) |
| Tamil Nadu | tamil-nadu | 872 | UGC 2(f)/12(B) |
| Telangana | telangana | 370 | UGC 2(f)/12(B) |
| Tripura | tripura | 27 | UGC 2(f)/12(B) |
| Uttar Pradesh | uttar-pradesh | 3589 | UGC 2(f)/12(B) |
| Uttarakhand | uttarakhand | 97 | UGC 2(f)/12(B) |
| West Bengal | west-bengal | 555 | UGC 2(f)/12(B) |

## Blocked / Manual-Only Sources

- **NIRF India Rankings (Colleges)** (https://www.nirfindia.org/Rankings/2024/CollegeRanking.html, 2025/CollegeRanking.html): returned 403 Forbidden.
- **AISHE Portal** (https://aishe.gov.in/): interactive portal without an unauthenticated bulk CSV/JSON endpoint.

## Manual-Drop Instructions

To enrich or add records from NIRF or AISHE:
1. Download the CSV or JSON export manually in a browser.
2. Place the file(s) in data-staging/manual-drop/arts-science-commerce/.
3. Re-run python scripts/ingest/arts-science-commerce/fetch.py (it will merge and deduplicate automatically).
