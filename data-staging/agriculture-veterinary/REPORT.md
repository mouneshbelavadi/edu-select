# Agriculture & Veterinary - Ingestion Report

**Total normalized institutions:** 42 (across 36 states/UTs, 0 validation errors)

## Sources Used
- **ICAR** (`https://icar.org.in/agricultural-universities`) - 200 OK
- **Wikipedia** (`Category:Agricultural_universities_and_colleges_in_India`, `Category:Veterinary_schools_in_India`) - 200 OK
- **OpenAlex** (`https://api.openalex.org/institutions`) - 200 OK

## Blocked / Unreachable Sources
- `https://education.icar.gov.in/` - DNS error (`getaddrinfo failed`)
- `https://vci.dadf.gov.in/` - DNS error (`getaddrinfo failed`)
- `https://dahd.nic.in/` - DNS error (`getaddrinfo failed`)

## Fields Filled %
- `name`, `category`, `state`, `stateSlug`, `source`, `sourceUrl`, `fetchedAt`: **100.0%**
- `city`: **66.7%** (28/42)
- `type`: **0.0%** (0/42)
- `website`: **64.3%** (27/42)

## Manual-Download Instructions
Place CSV or JSON files in `data-staging/manual-drop/agriculture-veterinary/` with `name`, `state` (or `stateSlug`), and optional `city`, `type`, `website`, `source`, `sourceUrl`, then re-run `python scripts/ingest/agriculture-veterinary/fetch.py`.

## Per-State Counts (All 36 States/UTs)
| State / UT | Slug | Count | Sources |
|---|---|---:|---|
| Andaman and Nicobar Islands | `andaman-and-nicobar-islands` | 0 | - |
| Andhra Pradesh | `andhra-pradesh` | 1 | OpenAlex |
| Arunachal Pradesh | `arunachal-pradesh` | 0 | - |
| Assam | `assam` | 2 | Wikipedia |
| Bihar | `bihar` | 2 | OpenAlex, Wikipedia |
| Chandigarh | `chandigarh` | 0 | - |
| Chhattisgarh | `chhattisgarh` | 0 | - |
| Dadra and Nagar Haveli and Daman and Diu | `dadra-and-nagar-haveli-and-daman-and-diu` | 0 | - |
| Delhi | `delhi` | 0 | - |
| Goa | `goa` | 0 | - |
| Gujarat | `gujarat` | 0 | - |
| Haryana | `haryana` | 1 | OpenAlex |
| Himachal Pradesh | `himachal-pradesh` | 2 | OpenAlex, Wikipedia |
| Jammu and Kashmir | `jammu-and-kashmir` | 0 | - |
| Jharkhand | `jharkhand` | 0 | - |
| Karnataka | `karnataka` | 1 | OpenAlex |
| Kerala | `kerala` | 3 | OpenAlex, Wikipedia |
| Ladakh | `ladakh` | 0 | - |
| Lakshadweep | `lakshadweep` | 0 | - |
| Madhya Pradesh | `madhya-pradesh` | 1 | OpenAlex |
| Maharashtra | `maharashtra` | 6 | OpenAlex, Wikipedia |
| Manipur | `manipur` | 0 | - |
| Meghalaya | `meghalaya` | 0 | - |
| Mizoram | `mizoram` | 0 | - |
| Nagaland | `nagaland` | 0 | - |
| Odisha | `odisha` | 1 | OpenAlex |
| Puducherry | `puducherry` | 0 | - |
| Punjab | `punjab` | 2 | OpenAlex, Wikipedia |
| Rajasthan | `rajasthan` | 4 | OpenAlex, Wikipedia |
| Sikkim | `sikkim` | 0 | - |
| Tamil Nadu | `tamil-nadu` | 4 | OpenAlex, Wikipedia |
| Telangana | `telangana` | 4 | OpenAlex, Wikipedia |
| Tripura | `tripura` | 0 | - |
| Uttar Pradesh | `uttar-pradesh` | 4 | OpenAlex |
| Uttarakhand | `uttarakhand` | 3 | OpenAlex, Wikipedia |
| West Bengal | `west-bengal` | 1 | Wikipedia |
