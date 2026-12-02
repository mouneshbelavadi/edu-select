# Engineering Ingest Report

- **Generated at**: 2026-12-02
- **Total States/UTs**: 36
- **Total Normalized Records**: 449
- **Validation**: 31 non-empty files passed `validate_staged_file`; 5 empty (`[]`) files flagged by `validate_staged_file` (`nagaland.json`, `andaman-and-nicobar-islands.json`, `dadra-and-nagar-haveli-and-daman-and-diu.json`, `ladakh.json`, `lakshadweep.json`).

## Field Coverage (449 records)

| Field | Filled | % |
| --- | --- | --- |
| `name` | 449 | 100.0% |
| `state` / `stateSlug` | 449 | 100.0% |
| `city` | 45 | 10.0% |
| `website` | 45 | 10.0% |
| `type` | 0 | 0.0% |
| `pincode` | 0 | 0.0% |
| `district` | 0 | 0.0% |
| `affiliation` | 0 | 0.0% |

## Per-State Counts & Sources

| State/UT Slug | Count | Sources |
| --- | ---: | --- |
| andaman-and-nicobar-islands | 0 | - |
| andhra-pradesh | 20 | wikipedia |
| arunachal-pradesh | 2 | wikipedia |
| assam | 16 | openalex, wikipedia |
| bihar | 49 | openalex, wikipedia |
| chandigarh | 3 | wikipedia |
| chhattisgarh | 11 | openalex, wikipedia |
| dadra-and-nagar-haveli-and-daman-and-diu | 0 | - |
| delhi | 12 | openalex, wikipedia |
| goa | 8 | wikipedia |
| gujarat | 14 | openalex, wikipedia |
| haryana | 17 | openalex, wikipedia |
| himachal-pradesh | 9 | openalex, wikipedia |
| jammu-and-kashmir | 6 | wikipedia |
| jharkhand | 15 | openalex, wikipedia |
| karnataka | 32 | openalex, wikipedia |
| kerala | 16 | openalex, wikipedia |
| ladakh | 0 | - |
| lakshadweep | 0 | - |
| madhya-pradesh | 25 | openalex, wikipedia |
| maharashtra | 19 | openalex, wikipedia |
| manipur | 3 | wikipedia |
| meghalaya | 3 | wikipedia |
| mizoram | 2 | wikipedia |
| nagaland | 0 | - |
| odisha | 32 | openalex, wikipedia |
| puducherry | 2 | wikipedia |
| punjab | 3 | openalex |
| rajasthan | 9 | openalex, wikipedia |
| sikkim | 4 | wikipedia |
| tamil-nadu | 44 | openalex, wikipedia |
| telangana | 12 | openalex, wikipedia |
| tripura | 3 | wikipedia |
| uttar-pradesh | 17 | openalex, wikipedia |
| uttarakhand | 12 | openalex, wikipedia |
| west-bengal | 29 | openalex, wikipedia |

## Blocked Sources & Manual-Drop Instructions

1. **AICTE Approved Institutes Dashboard & API** (`https://facilities.aicte-india.org/dashboard/pages/dashboardaicte.php` and `approvedinstituteserver.php`) — blocked/timed out for automated HTTP requests.
   - **Manual Download**: Open the AICTE Dashboard in a browser, filter by Program = `Engineering and Technology`, export to CSV/JSON, and save into `data-staging/manual-drop/engineering/`.
2. **NIRF Engineering Rankings** (`https://www.nirfindia.org/Rankings/2024/EngineeringRanking.html` and `2025/EngineeringRanking.html`) — blocked for automated HTTP requests.
   - **Manual Download**: Open the NIRF Engineering Ranking page in a browser, export/save the table as CSV or JSON (with `name`, `state`, `city`, `website`), and place it in `data-staging/manual-drop/engineering/`.

Re-running `python scripts/ingest/engineering/fetch.py` will automatically ingest any CSV/JSON files placed in `data-staging/manual-drop/engineering/`.
