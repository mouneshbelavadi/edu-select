# EduSelect Institution Ingestion Schema (`data-staging`)

## 1. Category Slugs & ID Prefixes
- `engineering` (`eng`)
- `medical` (`med`)
- `puc` (`puc`)
- `bba` (`bba`)
- `mba` (`mba`)
- `architecture` (`arch`)
- `agriculture-veterinary` (`agri`)
- `arts-science-commerce` (`deg`)
- `polytechnic` (`poly`)
- `law` (`law`)

## 2. Canonical States & Union Territories (36)
### 28 States
`andhra-pradesh` (Andhra Pradesh, `ap`), `arunachal-pradesh` (Arunachal Pradesh, `ar`), `assam` (Assam, `as`), `bihar` (Bihar, `br`), `chhattisgarh` (Chhattisgarh, `cg`), `goa` (Goa, `ga`), `gujarat` (Gujarat, `gj`), `haryana` (Haryana, `hr`), `himachal-pradesh` (Himachal Pradesh, `hp`), `jharkhand` (Jharkhand, `jh`), `karnataka` (Karnataka, `ka`), `kerala` (Kerala, `kl`), `madhya-pradesh` (Madhya Pradesh, `mp`), `maharashtra` (Maharashtra, `mh`), `manipur` (Manipur, `mn`), `meghalaya` (Meghalaya, `ml`), `mizoram` (Mizoram, `mz`), `nagaland` (Nagaland, `nl`), `odisha` (Odisha, `od`), `punjab` (Punjab, `pb`), `rajasthan` (Rajasthan, `rj`), `sikkim` (Sikkim, `sk`), `tamil-nadu` (Tamil Nadu, `tn`), `telangana` (Telangana, `ts`), `tripura` (Tripura, `tr`), `uttar-pradesh` (Uttar Pradesh, `up`), `uttarakhand` (Uttarakhand, `uk`), `west-bengal` (West Bengal, `wb`).

### 8 Union Territories
`andaman-and-nicobar-islands` (Andaman and Nicobar Islands, `an`), `chandigarh` (Chandigarh, `ch`), `dadra-and-nagar-haveli-and-daman-and-diu` (Dadra and Nagar Haveli and Daman and Diu, `dn`), `delhi` (Delhi, `dl`), `jammu-and-kashmir` (Jammu and Kashmir, `jk`), `ladakh` (Ladakh, `la`), `lakshadweep` (Lakshadweep, `ld`), `puducherry` (Puducherry, `py`).

## 3. ID Rule
`<prefix>-<stateCode>-<seq>-<nameSlug>` (e.g., `eng-mh-001-iit-bombay`). Must be globally unique across `src/data/institutions/` and `data-staging/`.

## 4. Staged Normalized Record Schema
Every staged record in `data-staging/<category>/normalized/<state-slug>.json` MUST have:
- `id`: string (unique)
- `name`: string (non-empty)
- `category`: one of the 10 category slugs
- `state`: canonical state/UT name
- `stateSlug`: canonical kebab-case slug
- `source`: string (e.g. `"AICTE"`, `"NMC"`, `"NIRF"`, `"CoA"`, `"BCI"`, `"AISHE"`, `"OpenAlex"`, `"Wikipedia"`)
- `sourceUrl`: valid `http://` or `https://` URL
- `fetchedAt`: ISO-8601 UTC timestamp

Optional fields (leave `null`/omitted if source does not provide):
- `city`, `district`, `pincode` (6-digit Indian pincode `^[1-9][0-9]{5}$`), `type` (`Government` | `Private` | `Aided` | `Deemed` | `Autonomous`), `affiliation`, `website`, `email`, `phone`, `establishedYear` (int), `coursesOffered` (string[]), `lat`, `lng`, `aicteId`, `nmcId`, `aisheCode`.
