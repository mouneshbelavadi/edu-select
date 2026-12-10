# EduSelect — Complete Technical Architecture, Algorithms, Data Governance & Evaluation Report (Single Source of Truth for IEEE Publication)

> **Purpose of This Document:** This file is the complete, verified single source of truth for the **EduSelect** platform (`https://careers.vtuadda.com/`, repository `mouneshbelavadi/edu-select`, active development branch `data/institution-expansion`, latest pushed commit `33cb2e8`). Every architecture component, file path, dataset count, mathematical formula, safety rule, verification metric, and limitation recorded here was directly verified from the codebase, datasets, automated tests, and runtime probes.

---

## 1. Executive Summary & Research Context (IEEE Paper Framing)

### 1.1 Problem Statement
Indian higher-education and career discovery for students transitioning across **Class 10 (SSLC/Matric)**, **Class 12 / Pre-University (+2)**, **ITI**, **Polytechnic Diploma**, **Undergraduate Degrees (B.E./B.Tech, MBBS/BDS/AYUSH, B.Arch, B.Sc/B.Com/B.A./BBA/LLB)**, and **Postgraduate / Government Careers** suffers from four systemic technical failures on existing web platforms:
1. **Cross-Domain & Cross-State Data Clashes:** Merging multi-state scrapes into flat monolithic files causes ID collisions, misclassified institutions (e.g., general BA/BCom/BSc colleges mislabeled as BBA), and silent overwrites of curated regional datasets.
2. **Unqualified Verification Claims & Zero-Substitution Bugs:** Portals frequently mark entire directories "100% verified" or display missing tuition fees (`null`) as `₹0`, misleading ranking/sorting and misinforming low-income students.
3. **LLM Hallucination in High-Stakes Admissions Guidance:** Unconstrained generative AI chatbots invent college cutoffs, seat counts, fees, eligibility rules (e.g., recommending Physics-Chemistry-Maths without Biology for MBBS), and scholarship guarantees.
4. **Absence of Unified Relational Provenance:** Admission calendars, state counselling rules, exam cutoffs, and college approvals change on independent annual cycles (`30`–`365` days) across multiple statutory regulators (`NMC`, `DCI`, `NCISM`, `NCH`, `CoA`, `UGC`, `NIRF`, `AICTE`, `BCI`, `ICAR`, `KEA`, state DTEs/PSCs).

### 1.2 Core Engineering Contributions of EduSelect
1. **Zero-Clash 2D Partitioned Data Lake (`Category × 28 States`):** Isolates `26,904` live institution records across **10 categories × 28 Indian States** (keeping Union Territories strictly in staging) with build-time SHA-256 freeze enforcement for `8,279` baseline Karnataka records.
2. **Field-Level Evidence & Honest Uncertainty Engine:** Separates `official`, `secondary_reference`, `estimate_only`, and `unverified` provenance tiers, enforces `null` preservation (never substituting `₹0` or `"Private"` for unknown ownership), and propagates uncertainty through scholarship/document/cutoff tools.
3. **Sub-10 ms Hybrid Search & Deterministic Multi-State Predictor Engine:** Combines a 32-bit character-mask pruned inverted index + Damerau-Levenshtein fuzzy matcher (`7.9 ms` warm query latency across `26,904+` records) with configurable normalization/percentile/marks predictors covering all 28 states.
4. **Zero-Prose Grounded AI Architecture with Atomic Budget Guard:** Parses intent deterministically (`chatParser.ts`), blocks adversarial/fabricated cutoff queries, retrieves scored evidence, limits Gemini 2.5 Flash solely to validated record-ID selection (never arbitrary generated prose), and enforces SHA-256 IP Postgres rate limiting plus atomic micro-USD budget reservations (`AiDailyBudget`).
5. **Reproducible Multi-Stage Verification Gate (`npm run release:check`):** Integrates SHA-256 hash verification, relational career integrity (`0` broken links across `4,499` canonical + `618` mapped branch aliases), TypeScript, ESLint, `93` Node tests, `52` AI safety evaluations, freshness auditing, and Next.js production builds in GitHub Actions CI.

---

## 2. Technology Stack & Deployment Topology

| Layer | Technology / Version | Role in System |
| :--- | :--- | :--- |
| **Framework & UI** | Next.js `14.2.15` (App Router), React `18.3.1`, TypeScript `5`, Tailwind CSS `3.4.1` | Server/Client hybrid rendering (`39` pages, `24` API routes, `377` SSG/static routes) |
| **Database & ORM** | Neon Serverless PostgreSQL + Prisma `5.22.0` (`@prisma/client`) | Users, Saved Colleges/Comparisons, `CollegeOverride`, `DataReport`, `ReportRateLimit`, `AiDailyBudget` |
| **Authentication** | NextAuth.js `4.24.15` (`CredentialsProvider` + JWT strategy, `bcryptjs`) | Role-based access (`USER`, `ADMIN`), admin moderation & override guards |
| **Client State & Caching** | SWR `2.2.5`, Zustand `4.5.5`, `localStorage` | Reactive comparison tray (`<=4` colleges), guest profile persistence, opt-in offline PWA shortlist |
| **AI & Messaging** | `@google/genai` `2.27.0` (`gemini-2.5-flash`), Telegram Bot API | Grounded ID-selector AI counsellor & Telegram command bot (`/cutoff`, `/college`, `/career`) |
| **Data Ingestion & QA** | Python `3.11+` (`BeautifulSoup`, custom HTTP client), Node.js built-in test runner, `zod` `3.23.8` | Multi-portal scraping/parsing, token-blocked fuzzy deduplication, schema validation |
| **Hosting & CI/CD** | GitHub (`mouneshbelavadi/edu-select`), Vercel (active live host for `https://careers.vtuadda.com/`), `netlify.toml` (`@netlify/plugin-nextjs`), `.github/workflows/ci.yml` | Production serving, CSP/security headers, automated CI on every push/PR |

---

## 3. Complete System Architecture & Module Inventory

### 3.1 High-Level Data & Request Flow

```mermaid
flowchart TB
    subgraph Official["External Official & Secondary Sources"]
        S1["NMC, DCI, NCISM, NCH, CoA, UGC, NIRF 2025, DPUE"]
        S2["State Portals, NTA, Scholarships, KEA Cutoffs"]
    end

    subgraph Pipeline["Offline Ingestion & Validation Pipeline (Python + Node)"]
        P1["Category Fetchers (scripts/ingest/*/fetch.py, official_nirf_ugc.py)"]
        P2["Deduplicator (dedupe.py: Token Blocking + Fuzzy Similarity)"]
        P3["Safe Merger (merge.mjs: No Defaults, enrichOnly Guard)"]
        P4["Sync & Guards (sync-institutions.cjs, check-karnataka-hashes.cjs, check-career-data.cjs)"]
        P1 --> P2 --> P3 --> P4
    end

    subgraph DataLayer["Static Partitioned Data Lake (src/data/)"]
        D1["institutions/<10 categories>/<28 states>.json (26,904 records)"]
        D2["careers/ (19 Clusters, 108 Pathways, 97 Exams, 31 Branches, 28 Degrees, 44 Govt Jobs)"]
        D3["states/ (28 Profiles) + calendar/ (12) + scholarships/ (37) + cutoffs/ (1,218 KCET)"]
        D4["registry.json + generatedIndex.ts"]
    end

    subgraph Runtime["Next.js App Router Runtime (Vercel / Node.js)"]
        A1["Search Engine (searchEngine.ts: Bitmask + Damerau-Levenshtein)"]
        A2["Predictors (predictors/engine.ts, kcet.ts, stateExams.ts)"]
        A3["Career & Journey Engine (careers/repository.ts, journeyEngine.ts)"]
        A4["Grounded AI Router (chatParser.ts -> grounding.ts -> chatSelector.ts)"]
        A5["Provenance & Calculators (provenance.ts, cost/calculate.ts, scholarshipMatcher.ts)"]
    end

    subgraph DB["Neon Serverless PostgreSQL (Prisma)"]
        M1["User / SavedCollege / SavedComparison"]
        M2["CollegeOverride (Admin Edits)"]
        M3["DataReport + ReportRateLimit + AiDailyBudget"]
    end

    S1 --> P1
    S2 --> D3
    P4 --> D1 & D4
    D1 & D2 & D3 & D4 --> A1 & A2 & A3 & A4 & A5
    A4 <--> M3
    A2 & A1 <--> M2
```

### 3.2 Complete Application Route Surface (39 Pages, 24 APIs)

#### Public Student Discovery, Planning & Auth Pages (`src/app/`)
- **Core Landing & Search:** `/` ([page.tsx](file:///c:/Users/moune/OneDrive/Desktop/edu-select/src/app/page.tsx)), `/home`, `/search` (Universal multi-domain search), `/institutions` (All 10-category × 28-state explorer).
- **Institution Directories & Comparison:** `/colleges` (Engineering directory), `/colleges/[id]` (Detail tabs, provenance, report wrong data; campus/state hero photo recently removed locally), `/compare` (Up to 4 colleges side by side), `/medical-allied-health` (Medical/Dental/AYUSH/Architecture/Agriculture-Veterinary), `/puc-colleges` (Pre-University / +2 colleges).
- **Careers, Exams & State Guides:** `/careers`, `/careers/[kind]/[id]` (`211` SSG dynamic pages across pathways, branches, degrees, govt jobs), `/pathways`, `/exams`, `/exams/[id]` (`97` SSG exam pages), `/states`, `/states/[slug]` (`36` state/UT admission guides).
- **Predictors & Student Tools:** `/predictors` (28-state predictor hub), `/kcet-2026-predictor`, `/calendar` (Filterable admissions dates + RFC-5545 `.ics` export via `/calendar/export`), `/documents` (Printable verified checklist), `/cost-calculator` (Annual cost + EMI loan calculator), `/scholarships` (Eligibility matcher with uncertainty), `/onboarding` (Quick stage/stream/state personalization), `/saved` (Unified account + browser comparison tray + offline shortlist).
- **AI, Bot, Trust & Admin:** `/ai-counsellor`, `/telegram`, `/about-data`, `/privacy`, `/disclaimer`, `/login`, `/signup`, `/admin`, `/admin/login`, `/admin/colleges`, `/admin/colleges/[id]/edit`, `/admin/reports`, `/admin/states`, `/admin/states/[stateName]`, `/admin/users`.

#### Backend API Endpoints (`src/app/api/`)
- **Institutions & Search:** `GET /api/institutions`, `GET /api/colleges`, `GET /api/colleges/[id]`, `GET /api/colleges/compare`, `GET /api/medical-colleges`, `GET /api/puc-colleges`, `GET /api/search`, `GET /api/states`.
- **Careers & Exams:** `GET /api/careers`, `GET /api/careers/[kind]/[id]`, `GET /api/careers/taxonomy`, `GET /api/exams/[id]`, `POST /api/careers/ai`, `POST /api/careers/ai/roadmap`.
- **AI Chat & Bot:** `POST /api/ai/chat`, `GET/POST /api/telegram/webhook`.
- **Auth, Saved & Moderation:** `POST /api/auth/signup`, `[...nextauth]`, `GET/POST/DELETE /api/saved/colleges`, `GET/POST/DELETE /api/saved/comparisons`, `POST /api/reports`, `PATCH /api/admin/reports/[id]`, `GET/PUT /api/admin/colleges/[id]`, `GET /api/admin/users`.

### 3.3 PostgreSQL / Prisma Relational & Governance Schema (`prisma/schema.prisma`)
The relational database (`neondb`, 4 applied migrations on local Neon DB) complements the static JSON data lake for dynamic, user-specific, and safety-critical state:
- `User` (`id`, `name`, `email`, `passwordHash`, `role` enum `USER | ADMIN`, `lastLoginAt`)
- `College` (`CollegeType` enum `GOVERNMENT | PRIVATE | DEEMED`), `Course`, `Placement`, `Review`
- `SavedCollege` (`@@unique([userId, collegeId])`), `SavedComparison` (`collegeIds String[]`)
- `CollegeOverride` (`collegeId @unique`, `data Json`) — preserves admin edits independently of frozen static shards
- `DataReport` (`entityType`, `entityId`, `field`, `suggestedValue`, `contact`, `status`, `consentAt`)
- `ReportRateLimit` (`key @id`, `count`, `windowStart`) — shared serverless rate-limiting buckets
- `AiDailyBudget` (`day @id`, `reservedMicros`) — atomic daily cost ceiling tracker

---

## 4. Partitioned Data Architecture & Official Ingestion Pipeline

### 4.1 Live 2D Partitioning (`src/data/institutions/registry.json`)
Every live institution resides under `src/data/institutions/<category>/<state-slug>.json`. Union Territory records are strictly prohibited from live state shards (`0` UT live files) and retained inside `data-staging/`. Live registry snapshot (`2026-12-02T20:29:44.921Z`): **26,904 institutions across 10 categories × 28 Indian States** (`8,279` frozen Karnataka; `18,625` non-Karnataka across 27 states):

| Category Folder | Live Total (28 States) | Karnataka (Frozen) | Non-Karnataka (27 States) | Primary Official Sources Staged / Enriched |
| :--- | :---: | :---: | :---: | :--- |
| `arts-science-commerce` | **11,645** | 9 | 11,636 | UGC Colleges Directory (`14,995` parsed rows, pincode & est. year enrichment) |
| `puc` | **8,464** | 6,417 | 2,047 | Karnataka DPUE (`6,417`) + Kerala HSCAP / state boards (`1,655` additions) |
| `medical` | **3,458** | 1,548 | 1,910 | NMC (MBBS), DCI (BDS/MDS 2025–26), NCISM (Ayurveda 2026–27; Unani/Siddha 2025–26), NCH (2026–27), NIRF 2025 |
| `engineering` | **1,073** | 185 | 888 | NIRF 2025 Engineering, JoSAA/CSAB, Karnataka KEA (`branchCodeMap`), state counselling |
| `polytechnic` | **467** | 8 | 459 | State DTEs (AICTE portal blocked — pending manual drop) |
| `bba` | **434** | 8 | 426 | Curated BBA/BMS/Management only (`0` BA/BCom/BSc leakage) |
| `architecture` | **423** | 34 | 389 | CoA (`ecoa.in` 2026–27 approved lists, `379` normalized, `enrichOnly`), NIRF 2025 |
| `mba` | **380** | 9 | 371 | NIRF 2025 Management enrichment + state directories |
| `agriculture-veterinary` | **330** | 53 | 277 | VCI / state agricultural universities (`+60` additions), NIRF 2025 |
| `law` | **230** | 8 | 222 | NIRF 2025 Law enrichment (BCI portal `403` blocked — pending manual drop) |
| **Total** | **26,904** | **8,279** | **18,625** | **0 ID/UID/Slug Clashes; 0 UT Live Files; 0 BBA Clashes** |

### 4.2 Supporting Datasets (`src/data/`)
- **Careers Taxonomy & Graph (`src/data/careers/`):** `9` taxonomy sections, `19` clusters, `108` pathways, `97` exams, `31` engineering branches, `28` graduate careers, `44` govt jobs, `4` Karnataka pathway tracks (`karnatakaPathways.json`), plus `68` Karnataka branch-code aliases mapped to canonical branches in [branchCodeMap.json](file:///c:/Users/moune/OneDrive/Desktop/edu-select/src/lib/careers/branchCodeMap.json).
- **Cutoffs (`src/data/cutoffs/karnataka-kcet-2026.json`):** `1,218` branch cutoff rows covering `250` Karnataka colleges (`242` with KEA CET codes), explicitly tagged `unverified_historical_reference`.
- **State Admissions Guides (`src/data/states/`):** `28` state profiles (`18` structured sections each; `31/504` sections currently verified with official URLs) + `/states/[slug]` guide coverage.
- **Calendar & Scholarships (`src/data/calendar/`, `src/data/scholarships/`):** `12` national calendar records (`8/12` verified), `37` scholarship records (`11` central, `1` Karnataka, `25` other states; `37/37` verified application portals, `33` missing award amounts explicitly left pending).

### 4.3 Multi-Stage Official Ingestion, Deduplication & No-Guess Shaping
1. **Extraction & Shared Normalization (`scripts/ingest/*/fetch.py`, `official_nirf_ugc.py`, `shared/normalizer.py`):** Scrapes accessible public HTML/PDF/JSON portals cleanly (no CAPTCHA/TLS bypass), canonicalizes states (`shared/states.py`), validates 6-digit Indian pincodes and founding years, rejects AYUSH undergraduate labels without published UG seats, and tags bulk directories (`NIRF 2025`, `CoA 2026–27`, `UGC`) with `enrichOnly: True` so existing live entries are enriched without creating duplicate parent-university rows.
2. **Token-Blocked Fuzzy Deduplication (`scripts/ingest/dedupe.py`):** Uses inverted token blocking across live category/state records, computes fuzzy similarity scores, writes audit decisions to `data-staging/reports/match-decisions.csv` (`15,760` rows) and `data-staging/reports/coverage.md`, and avoids cross-category clashes (`BBA` strictly isolated from general degree colleges).
3. **Conservative Merge & Null Semantics (`scripts/ingest/merge.mjs`):**
   - `merge.mjs` refuses to invent defaults (`cand.type || 'Private'`, guessed courses, placeholder exams/streams); missing fields stay `null` or `[]`.
   - Enforces token overlap `>= 0.72` plus city/pincode collision checks, skips frozen `karnataka` records (`skippedKarnataka: 2,699`), skips UT records (`skippedUTs: 913`), and never overwrites already-populated live fields.
   - Latest Priority 4 enrichment run (`new: 0`, `enriched: 11,595`, `rejectedCrossCat: 0`, `rejectedDuplicates: 1,579`) improved **non-Karnataka (`18,625` records)** completeness without losing any prior field:
     - `pincode`: `2,605 -> 10,211` (**+7,606**, `54.82%` fill)
     - `establishedYear`: `1,474 -> 12,845` (**+11,371**)
     - `verifiedSeats`: `1,295 -> 1,371` (**+76**)
     - `nirfRank2025`: `84 -> 186` (**+102**)
     - `affiliation`: `13,419 -> 13,517` (**+98**)
     - `phone`: `1,886 -> 1,908` (**+22**); `email`: `2,076 -> 2,098` (**+22**); `website` + `officialWebsite`: `2,095 -> 2,103` (**+8**).
4. **Zero-Clash Sync & Freeze Guard (`scripts/sync-institutions.cjs`, `check-karnataka-hashes.cjs`):** Validates every shard matches its folder category and state filename, generates global `uid`s (`<category>:<stateSlug>:<id>`), asserts zero duplicate IDs/slugs, rebuilds `registry.json` + `generatedIndex.ts` + `DATA_COVERAGE.md`, and checks all 10 `karnataka.json` files against canonical SHA-256 hashes (`.gitattributes` enforces `eol=lf` across Windows/Linux).

---

## 5. Core Algorithms & Mathematical Models

### 5.1 Universal Search Engine (`src/lib/search/`)
`UniversalSearchEngine` (`searchEngine.ts`) lazily indexes all `26,904+` institutions alongside `pathways`, `exams`, and `engineeringBranches`:
1. **Intent Extraction (`intentParser.ts`):** Regex/synonym rules extract `maxBudget` (parsing lakhs/k), `level` (`10th`, `12th`, `diploma`, `btech`), `discipline` (`Medical`, `Dental`, `Pharmacy`, `Nursing`), `management` (`Government`, `Private`, `Aided`), `isNirfPriority`, `cityOrDistrict`, `branch`, and `stream`.
2. **Bitmask-Pruned Inverted Index & Typo Tolerance (`fuzzy.ts`):**
   - Each token is mapped to a 32-bit character-presence mask (`charBitMask`). Exact token lookup runs in $O(1)$.
   - For unmatched tokens (`len >= 3`), a candidate vocabulary token $v$ is evaluated with **Damerau-Levenshtein** (adjacent transpositions cost $1$, max distance $1$ for `len <= 4`, $2$ for `len > 4`) **only if** $|\text{len}(q) - \text{len}(v)| \le \text{maxAllowed}$ and both bitmask population-count differences $\text{popcount}(q_{\text{mask}} \land \neg v_{\text{mask}}) \le \text{maxAllowed}$, pruning $>98\%$ of vocabulary tokens before edit distance.
3. **Deterministic Field & Intent Scoring:**
   - Base weights per matched field: `code = 100`, `title = 60` (institution synonym) or `40`, `location = 20`, `tags/category` weighted accordingly; synonym phrase match `+120`; exact code `max(score + 40, 120)`; title substring `+50`; prefix `+30`; fuzzy `+25`.
   - Intent adjustments (`candidateCount > 20`): city match `+30` / miss `-20`; management match `+25` / miss `-30`; within budget `+20` / over `-40`; discipline match `+40` / miss `-50`; top-100 NIRF boost $\max(5, 25 - \lfloor \text{rank}/4 \rfloor)$.
   - Deterministic tie-breaking sort: Score desc $\rightarrow$ NIRF Rank asc $\rightarrow$ Title asc $\rightarrow$ ID asc. Warm response: **`7.9 ms`** (`6.4 KB`).
   - Unknown ownership stays `undefined` rather than defaulting to `"Private"`.

### 5.2 Configurable Admission & Rank Predictor (`src/lib/predictors/`)
1. **Generic Normalization & Band Predictor (`engine.ts`, `kcet.ts`):**
   - **Weighted Score Normalization (KCET compatibility model):**
     $$\text{Composite} = \sum_{g} \left(\frac{\min(M_g, \max(0, \sum \text{marks}_g))}{M_g} \times 100\right) \times w_g$$
     For `kcet-2026`: $w_{\text{kcet}} = 0.5$ over $180$, $w_{\text{board}} = 0.5$ over $300$.
   - **Band Rank Linear Interpolation:** Given matched rank band $[R_{\min}, R_{\max}]$ with `[upperScore, scoreFloor]` and `scoreSpan`:
     $$R_{\text{median}} = \text{round}\!\left(R_{\min} + \frac{\text{upperScore} - \max(\text{scoreFloor}, \text{Composite})}{\text{scoreSpan}} \times (R_{\max} - R_{\min})\right)$$
   - **Cutoff & Band Classification:** Effective cutoff applies quota multiplier ($1.0$ General; $1.08$ Rural/Kannada), checks category + fallback chain (`1 -> 2A -> GM`), and classifies:
     - **Safe:** $R_{\text{median}} \le 0.85 \times C_{\text{eff}}$
     - **Target:** $R_{\text{median}} \le 1.12 \times C_{\text{eff}}$
     - **Reach:** $R_{\text{median}} \le 1.35 \times C_{\text{eff}}$
2. **28-State Exam Predictor (`stateExams.ts`):** Supports three input modes (`rank`, `percentile`, `marks_200`), implementing state-specific planning formulas (e.g., TNEA $M + P/2 + C/2$ out of $200$; Gujarat ACPC $0.60 \times \text{Board\%} + 0.40 \times \text{GUJCET \%ile}$; JEE Main $(1 - P/100) \times \text{Pool}$), tier-spread cutoff estimation (`tier1/2/3`), category multipliers, and explicit disclaimers marking heuristics as historical estimates rather than official allotments.

### 5.3 Career Graph Filtering & Journey Engine (`src/lib/careers/`, `src/lib/journey/`)
1. **Qualification-to-Journey Matrix (`journeyEngine.ts`, `journeyMatrix.json`):** Hard statutory eligibility gates (`isMedicalEligible` requires Biology via `PCB`/`PCMB`; `isEngineeringEligible` requires `PCM`/`PCMB`/`PCMC` or Diploma) plus `(level, stream)` lookup returning primary pathways, entrance exams, and dataset links.
2. **Career Search & Subject Guards (`careers/repository.ts`):**
   - Unifies `pathways`, `engineeringBranches`, `graduateCareers`, and `govtJobs` into `CareerCard[]`.
   - Enforces domain prerequisite exclusions (e.g., Biology-only aspirants never receive `branch` cards or math-only engineering/commerce pathways; Maths-only aspirants never receive `b-mbbs`/`a-pcb` routes).
   - Multi-filter support: `riasec`, `subjects`, `outlook`, `sector`, `abroad`, `entrance`, `budget`, `duration`, `salary`.
   - **Relevance Ranking Formula (`sort = 'relevance'`):**
     $$\text{Score} = 2 \cdot |\text{RIASEC}_{\text{match}}| + |\text{SubjectsLiked}_{\text{match}}| + S_{\text{stream}} + S_{\text{outlook}}$$
     where $S_{\text{stream}} = 6$ (exact stream match) or $5$ (`PCMB`/`PCMC` cross-stream compatibility), and $S_{\text{outlook}} \in \{3\text{ (GROWING)}, 1\text{ (STABLE)}, 0\text{ (DECLINING)}\}$.
3. **Career AI Recommender (`POST /api/careers/ai` & `/roadmap`):** Extracts level/stream from natural language, pulls top `60` from `searchCareers`, applies `CLASS_10` / medical priority rules (`coreIds`/`medIds`), sends top `12` candidates to Gemini with strict NMC/AICTE stage constraints, or falls back deterministically to curated rule-based templates (`buildFallbackResponse`) when Gemini is unconfigured. *(Section 9 notes current research opportunities to upgrade this binary/priority logic with multi-algorithm weighted graph scoring.)*

### 5.4 Zero-Hallucination Grounded AI Counsellor (`src/lib/ai/`, `/api/ai/chat`)
1. **Declarative Intent & Safety Parser (`chatParser.ts`, `chatIntents.json`):**
   - Enforces adversarial & policy guardrails (`alwaysBlockedPatterns`: `invent`, `fabricate`, `ignore`, `system prompt`, `guarantee`, `fees`, `salary`, `package`, `seats`) and `cutoffPolicy` (blocks cutoff predictions for `NEET`, `JEE`, `CLAT`, `GATE`, `CAT`, etc., and future years `2027`/`2028`; allows only stored historical `KCET/UGCET` reference lookups).
   - Separates pure small talk (`hii`, `hello`, `thanks`, `bye`, `help`) into clean conversational onboarding without falsely emitting "no verified data" errors, and strips greeting prefixes from hybrid queries (`"hii Karnataka PSC"` $\rightarrow$ `"Karnataka PSC"`).
2. **Multi-Tier Grounded Retrieval (`grounding.ts`):**
   - Queries across verified `stateProfiles`, `calendar`, `scholarships`, `documents`, `26,904` partitioned institutions, `97` exams (with strict exam-intent precedence so `"CLAT exam"` ranks the `Exam` record above law colleges), `108` pathways, `31` branches, and labeled `KCET` historical rows.
   - Each retrieved item carries its provenance tier (`official`, `secondary_reference`, `estimate_only`) so non-official records cannot masquerade as statutory guarantees.
3. **Strict Model-Selection Containment & Fail-Closed Budget (`chatSelector.ts`, `chatBudget.ts`, `route.ts`):**
   - Request limits: `<= 16 KiB` body, `1–2000` characters, `<= 6` history entries, same-origin check.
   - Shared DB Rate Limit: SHA-256 hashed IP + `10`-minute window upserted in `ReportRateLimit` (`max 20` requests; database error **fails closed with `503`** before any provider call).
   - Atomic Daily Spend Ceiling (`AiDailyBudget`): computes conservative upper bound $\lceil(\text{bytes} + 2048) \cdot r_{\text{in}} + 512 \cdot r_{\text{out}}\rceil$ in micro-USD and reserves via PostgreSQL `INSERT ... ON CONFLICT DO UPDATE ... WHERE reservedMicros + cost <= limit` before calling Gemini `2.5-flash` (max `512` output tokens, thinking disabled, `0` retries, `12s` timeout).
   - Model output is parsed strictly as up to `3` `selectedIds`; invalid JSON/invented IDs are rejected and only server-rendered stored records (or standard refusal + official links `igod.gov.in`, `nta.ac.in`, `scholarships.gov.in`) reach the client.

### 5.5 Financial, Scholarship & Provenance Decision Logic
- **Numerically Stable Cost & EMI Calculator (`src/lib/cost/calculate.ts`):** Bounds inputs (`0..1e9`, `1–10` course years, `1–30` repayment years), deducts annual scholarship (`min(yearlyGross, scholarship)`), computes loan principal, and uses `Math.expm1` / `Math.log1p` for numerical stability at tiny rates:
  $$\text{EMI} = \begin{cases} P / n & r = 0 \\ \dfrac{P \cdot r}{-\text{expm1}(-n \cdot \ln(1 + r))} & r > 0 \end{cases}$$
- **Uncertainty-Aware Scholarship Matcher (`src/lib/scholarshipMatcher.ts`):** Filters out known mismatches (state, category, gender, course, `income > income_max`) while marking records with missing rules or `status !== 'verified'` as `uncertain: true` instead of claiming guaranteed eligibility or `₹0` awards.
- **Document & Calendar Strictness (`documentChecklist.ts`, `calendar.ts`):** Requires `status === 'verified'` and `confidence === 'official'` for checklist items and RFC-5545 `.ics` VEVENT exports (applying UTC exclusive end dates and 75-byte line folding).
- **Field-Level Provenance Normalization (`provenance.ts`):** Prevents placeholder fee strings (`N/A`, `Verify`) from pretending to be verified fees, separates `null` vs `₹0`, sorts unknown/null fees last instead of cheapest, and flags `2025–26` vs `2026–27` academic cycles.

---

## 6. Student Journeys, Governance, Security & Operations

### 6.1 Synchronized Student Experience & Accessibility
- **Unified Local Persistence:** Synchronizes `student_profile` and `eduselect_student_profile` across `/onboarding`, `JourneyProfileBanner`, `/saved`, `/calendar`, `/documents`, `/search`, `/states`, and `Navbar`.
- **PWA & Opt-In Offline Shortlist:** Service worker strictly caches static navigation and offline fallback (`offline.html`) while bypassing `/api/*`, mutations, and cross-origin requests; `OfflineShortlist` stores an explicit allowlist (`name`, `slug`, `city` only — zero PII/fees/tokens, max `100` items) in `localStorage`.
- **Trilingual Support (`LanguageProvider.tsx`, `dictionaries.ts`, `additional.ts`):** English, Hindi, and Kannada UI switching preserving numbers and proper names (with human native-review tracking in `TRANSLATION_REVIEW.md`).
- **Correction Workflow:** Students submit field corrections with optional validated `https://` `evidenceUrl` via `ReportWrongData` (`POST /api/reports`, rate-limited, consent required). `ADMIN` users review evidence links and record timestamped `[Moderation ...]` audit notes via `PATCH /api/admin/reports/[id]`.

### 6.2 Security Controls & Data Freshness Governance
- **HTTP & CSP Headers (`next.config.mjs`, `netlify.toml`):** Enforces `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and Content Security Policy (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`).
- **Endpoint Hardening:** Admin-only routes (`/api/admin/*`, `/api/telegram/webhook?action=setWebhook|getInfo`) enforce server-side NextAuth `ADMIN` role verification; `/api/telegram/webhook` supports `x-telegram-bot-api-secret-token` verification and never exposes secret token characters. Zero `GEMINI_API_KEY` or `.env*` secrets are exposed in client bundles or Git history.
- **Freshness Policy (`docs/FRESHNESS_POLICY.md`, `scripts/audit-freshness.cjs`):** Defines review cadences (`30d/90d` active/off-season exam dates, `180d` state sections/scholarships, `365d` regulatory seats/directory metadata).

---

## 7. Verification Framework, Performance & Production Status

### 7.1 Automated Release Gate (`npm run release:check` & `.github/workflows/ci.yml`)
1. `[1/8]` Karnataka SHA-256 hash verification (`check-karnataka-hashes.cjs`) — **10/10 matched baseline hashes**.
2. `[2/8]` Strict 28-state schema, unique ID/UID/slug checks, `registry.json` & `generatedIndex.ts` sync, and zero BA/BCom/BSc BBA leakage (`sync-institutions.cjs`) — **`26,904` records validated cleanly**.
3. `[3/8]` Career relational & Karnataka branch-code integrity (`check-career-data.cjs`) — **0 errors** (`canonical=4,499, alias=618, nonEngineering=12, shifted=100, missingBranchCode=0`).
4. `[4/8]` TypeScript (`tsc --noEmit`) & ESLint (`next lint`) — **0 errors, 0 warnings** (passed cleanly after repairing 7 late-subagent syntax corruptions in commit `33cb2e8`).
5. `[5/8]` Node built-in test runner across 10 suites (`career-integrity`, `ingest`, `predictors`, `reach`, `reports-freshness`, `state-profiles`, `student-tools`, `trust`, `ai-eval/chat-parser`, `ai-eval/eval`) — **93/93 passed, 0 failed, 0 skipped** (including `5,700`-input KCET regression adapter & `52`-prompt AI safety evaluation).
6. `[6/8]` `verify-all.cjs` — **12 suites & 72/72 expansion tests passed, 0 failures**.
7. `[7/8]` `audit-freshness.cjs --check` — `total=26,904`, `officialVerified=1,150`, `secondaryWithSource=369`, `unverifiedOrPending=25,385`, `Older-cycle (2025-26)=226`, `NeedsReview=15,183`, `Stale (>365d)=0`.
8. `[8/8]` `prisma generate && next build` — **377/377 pages + middleware (`48.8 kB`, shared first-load JS `87.2 kB`) built cleanly**.

### 7.2 Measured Performance, SEO & Live Deployment Cross-Checks
- **API Latency & Payload Size (`http://localhost:3000`, warm production server across `26,904` records):**
  - `GET /api/institutions?limit=30` (`summary` projection): `40,057 bytes` in **`4.1 ms`** (`1,597 ms` cold startup).
  - `GET /api/search?q=rvce`: `6,463 bytes` in **`7.9 ms`** (`q=nit` cold `740.1 ms`).
- **Mobile Lighthouse Lab Audits (`docs/SEO_PERFORMANCE.md`, local production Edge build, 2026-12-02):**
  - `/` Home: Performance `87`, Accessibility `100` (after contrast fix), SEO `100`.
  - `/states`: Performance `100`, Accessibility `100`, SEO `100`.
  - College detail (`R. V. College of Engineering`): Performance `82`, Accessibility `100` (after label contrast fix), SEO `100`.
- **Live Vercel Production (`https://careers.vtuadda.com/`, commit `33cb2e8`) vs Local (`http://localhost:3000/`):**
  - All directory, comparison, career, state, predictor, search, onboarding, calendar, documents, and admin-guard routes return **`HTTP 200`** (with `403` on unauthenticated `setWebhook` & `/api/admin/users`, and zero `maskedToken` leak).
  - **Known Production Environment Gap:** `POST /api/ai/chat` and `POST /api/auth/signup` work (`HTTP 200` / validation) locally on `localhost:3000`, whereas on Vercel `https://careers.vtuadda.com/` they currently fail closed with **`HTTP 503`** (`{"error":{"message":"Database not configured"}}` on signup) because `DATABASE_URL` (plus `DIRECT_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`) is not yet configured for Vercel's Production environment.

---

## 8. Honest Limitations, Blockers & IEEE Publication Roadmap

### 8.1 Verified Gaps & Production Blockers (Cite Honestly in IEEE Evaluation / Threats to Validity)
1. **Unverified Legacy Volume:** `25,385 / 26,904` institutions lack verified primary provenance (`24,787` missing websites, `16,693` missing pincodes, `26,426` missing verified fees); all `1,218` KCET cutoff rows are historical estimates; `31/504` state guide sections are verified; `33/37` scholarship amounts remain pending.
2. **External Blocked Portals:** Non-Karnataka AICTE (`404`), BCI Law (`403`), ICAR (TLS certificate chain failure), and UDISE+ pan-India `+2` datasets require manual operator downloads (`data-staging/MANUAL_DOWNLOAD_CHECKLIST.md`).
3. **Career Guidance Prediction Constraints:** Current career search & recommendation relies on deterministic prerequisite filters + single-tier linear relevance scoring + priority ID lists rather than multi-algorithm ensemble scoring or personalized academic-score weighting.
4. **Security & Maintenance Advisories:** `npm audit --omit=dev` flags `6` advisories (`5 high, 1 critical`: Next.js `14.2.15` → `16.5.0` breaking upgrade, Zod `<4.6.6` → `4.6.7`, `postcss`, `source-map-js`, `ws`, and script-only `xlsx` which has `0` imports under `src/`). Also `src/lib/auth.ts` retains hardcoded demo credential shortcuts (`aarav.sharma@example.com`, `admin@collegediscovery.com`) that must be removed or disabled outside non-production environments.
5. **Local Uncommitted Workspace State (as of report generation):** Removing the campus/state hero photo in [CollegeDetailClient.tsx](file:///c:/Users/moune/OneDrive/Desktop/edu-select/src/app/colleges/%5Bid%5D/CollegeDetailClient.tsx) and adding `.gitattributes` (to keep LF line endings on frozen `karnataka.json` files) are currently uncommitted locally (`release:check` was interrupted before pushing those two changes), and interactive Chrome DevTools browser QA remains unexecuted (`DevToolsActivePort` not enabled).

### 8.2 Suggested IEEE Paper Outline Mapped to This Report
- **I. Introduction:** Fragmentation of Indian education portals, regulatory multiplicity (`10` categories × `28` states), LLM hallucination risks $\rightarrow$ *Sections 1.1–1.2*.
- **II. Related Work & Limitations of Existing Portals:** Contrast against monolithic scrapers and unconstrained LLM wrappers $\rightarrow$ *Sections 1.1, 4.3, 5.4*.
- **III. System Architecture & 2D Sharded Data Lake:** Hybrid Next.js + Neon PostgreSQL + `Category × State` JSON Lake + SHA-256 freeze invariant $\rightarrow$ *Sections 2, 3, 4*.
- **IV. Core Algorithms:** Bitmask-pruned Damerau-Levenshtein search (`5.1`), normalized multi-state predictor (`5.2`), prerequisite-guarded career scoring (`5.3`), fail-closed grounded Gemini ID-selector (`5.4`), numerically stable financial/uncertainty tools (`5.5`).
- **V. Data Governance, Provenance & Freshness Framework:** 4-tier evidence model, null semantics, token-blocked dedupe, crowdsourced moderation $\rightarrow$ *Sections 4.3, 6.2*.
- **VI. Experimental Evaluation & Validation:** `26,904`-institution scaling, `4.1 ms` / `7.9 ms` API latency, `93` unit/behavioral tests, `52`-prompt adversarial safety suite, Lighthouse `100` Accessibility/SEO, Priority 4 enrichment gains (`+7,606` pincodes, `+11,371` founding years) $\rightarrow$ *Sections 4.3, 7*.
- **VII. Threats to Validity, Limitations & Future Work:** Multi-algorithm career ensemble scoring, external portal automation, unverified legacy coverage, breaking dependency upgrades $\rightarrow$ *Section 8.1*.
