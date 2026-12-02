# EduSelect — Higher Education & Career Discovery Platform

**Live Platform:** `careers.vtuadda.com`  
**Stack:** Next.js 14 (App Router) · TypeScript · Tailwind CSS · Prisma ORM · Neon PostgreSQL · Google Gemini 2.5 Flash

EduSelect is a structured higher-education discovery, cutoff prediction, and career-planning platform for Indian students and parents (from Class 10 and PUC/12th through Polytechnic, Engineering, Medical, Management, and Postgraduate paths).

---

## 1. Core Features

| Module | Route / API | What It Does |
| :--- | :--- | :--- |
| **All-Institutions Directory** | `/institutions`, `/api/institutions` | Browse & filter **26,904** state-partitioned records across all **10 categories** and **28 Indian States** with compact field-level provenance (`Official`, `Secondary`, `Estimate`, `Unverified`). |
| **Engineering Directory** | `/colleges`, `/states`, `/api/colleges` | Browse & filter **1,073** engineering institutions across **28 states** by NIRF 2025 rank, verified or estimated fees, ownership, exams, and branches. |
| **Medical & Allied Health** | `/medical-allied-health`, `/api/medical-colleges` | Explore **3,458** Medical/Dental/AYUSH/Nursing/Pharma/Allied Health institutes + **423** Architecture + **330** Agriculture & Veterinary institutes (`1,371` non-KA records with verified seat counts; cycle-labeled DCI/NMC/NCISM/NCH/CoA). |
| **PU / +2 Colleges Directory** | `/puc-colleges`, `/api/puc-colleges` | Filter **8,464** Pre-University / +2 colleges across **28 states** (including **6,417** Karnataka DPUE and **2,047** non-Karnataka colleges) by district, stream, and ownership. |
| **KCET Predictor (Estimate)** | `/kcet-2026-predictor`, `/predictors` | Heuristic 50:50 Board + CET compatibility estimate across **1,218** legacy branch cutoff rows plus pan-India state predictor tools (explicitly labeled as historical estimates, not an official allotment engine). |
| **College Comparison** | `/compare`, `/api/colleges/compare` | Side-by-side comparison of up to 4 colleges (NIRF rank, explicitly tagged verified/estimated/unavailable fees, courses, and provenance). |
| **Career Explorer & Pathways** | `/careers`, `/pathways`, `/exams`, `/api/careers` | **108** education pathways, **31** engineering branches, **97** entrance exams, **44** govt jobs (7th CPC pay scales), and **14** state diploma/degree tracks. |
| **AI Counsellor & Telegram Bot** | `/ai-counsellor`, `/telegram`, `/api/ai/chat` | Intent-parsed retrieval + bounded Gemini 2.5 Flash ID-selector grounded in verified platform records, student pathways, exams, and labeled KCET estimates (`src/data/ai/chatIntents.json`). |
| **Data Corrections & Admin** | `/admin/reports`, `/api/reports`, `/api/admin/reports/[id]` | Student wrong-data reporting (with optional official `evidenceUrl`) and role-protected Admin moderation audit log. |

---

## 2. Reorganized, Clash-Proof Data Architecture

All live institution data is strictly partitioned by **Category → State (28 Indian States)** inside `src/data/institutions/` so adding new state-wise categories never overwrites or clashes with existing data (Union Territories remain staged in `data-staging/` until promoted cleanly):

```text
src/data/
├── institutions/
│   ├── registry.json                     # Auto-generated manifest of all 26,904 records across categories, states & counts
│   ├── engineering/                      # 1,073 colleges across 28 states
│   ├── medical/                          # 3,458 Health Sciences & AYUSH colleges across 28 states
│   ├── puc/                              # 8,464 Pre-University / +2 colleges across 28 states
│   ├── architecture/                     # 423 Architecture colleges across 28 states (CoA 2026–27 enriched)
│   ├── agriculture-veterinary/           # 330 Agriculture & Veterinary colleges across 28 states
│   ├── bba/                              # 434 UG Management (BBA/BMS) colleges across 28 states
│   ├── mba/                              # 380 MBA / PGDM colleges across 28 states
│   ├── arts-science-commerce/            # 11,645 Degree (B.Com / B.Sc / B.A.) colleges across 28 states (UGC enriched)
│   ├── polytechnic/                      # 467 Diploma / Polytechnic institutes across 28 states
│   └── law/                              # 230 Law colleges across 28 states
├── cutoffs/
│   └── karnataka-kcet-2026.json          # 1,218 legacy UGCET reference cutoff rows (unverified historical reference)
├── careers/                              # Relational career pathways, exams, branches (with canonical KCET branch code map), govt jobs, taxonomy
├── states/                               # State admissions guides (28 state profiles; 36 guide routes under /states/[slug])
├── sources/                              # Raw build patches & upstream snapshots (non-runtime)
├── runtime/                              # Local dev fallback JSON stores (saved.json, users.json)
└── journeyMatrix.json                    # Student-level eligibility & journey routing rules
```

### How to Add Upcoming State-Wise Datasets Safely

1. Pick the target category folder (for example: `src/data/institutions/bba/` or `src/data/institutions/mba/` or `src/data/institutions/medical/`).
2. Create a file named after the state slug in kebab-case, e.g. `karnataka.json`, `maharashtra.json`, `tamil-nadu.json` (see `_template.example.json` inside each folder).
3. Run:
   ```bash
   npm run data:sync
   ```
   This automatically:
   - Validates that every record's `category` and `state` match its folder and filename (blocking cross-category or cross-state leaks).
   - Assigns collision-proof `uid` (`<category>:<stateSlug>:<id>`) and verifies **0 duplicate IDs and 0 duplicate slugs globally**.
   - Rebuilds `src/data/institutions/registry.json` and `src/lib/institutions/generatedIndex.ts` so `/api/institutions`, `/api/states`, search, and Next.js serverless builds pick up the new data automatically.

---

## 3. Codebase Map

- `src/app/` — Next.js App Router pages and API routes (`/api/colleges`, `/api/institutions`, `/api/medical-colleges`, `/api/puc-colleges`, `/api/states`, `/api/search`, `/api/careers`, `/api/ai/chat`).
- `src/lib/institutions/` — Auto-generated static shard index (`generatedIndex.ts`) and category/state-isolated repository (`repository.ts`).
- `src/lib/collegeRepository.ts` — Engineering college query & `CollegeOverride` merge layer.
- `src/lib/kcetPredictor.ts` — 50:50 composite rank & cutoff matcher.
- `src/lib/search/` — Multi-domain search engine with intent parsing, synonyms, and fuzzy matching.
- `src/types/institution.ts` — Canonical category definitions and record types.
- `scripts/sync-institutions.cjs` — Zero-clash validator and registry/index generator.
- `prisma/schema.prisma` — PostgreSQL schema (`User`, `College`, `Course`, `Placement`, `Review`, `SavedCollege`, `SavedComparison`, `CollegeOverride`).

---

## 4. Local Setup & Verification Commands

```bash
# Install dependencies
npm install

# Sync & validate all category/state institution shards
npm run data:sync

# Run authoritative release gate (hashes, 28-state isolation, career integrity, tsc, lint, tests, audit, build)
npm run release:check

# Run full pre-deploy verification + Next.js production build
npm run verify:all

# Run deterministic test suites (expansion & AI chat parser/grounding)
npm run test:expansion
npm run test:ai-eval
npm run test:500

# Start local development server
npm run dev
```

Copy `.env.example` to `.env.local` and configure `DATABASE_URL`, `DIRECT_URL`, `NEXTAUTH_SECRET`, and optionally `GEMINI_API_KEY`, `AI_DAILY_COST_CAP_USD`, and `TELEGRAM_BOT_TOKEN`.


## All-India expansion — current verification status (2 December 2026)

This section supersedes earlier claims that all records, cutoffs or salary bands are verified. Legacy institution/cutoff data remains unverified, and the KCET model is a compatibility estimate, not an officially verified formula.

New routes: `/states/[slug]` (36 guides across 28 states and 8 UTs, while live institution shards remain restricted to the 28 states), `/calendar` and `/calendar/export`, `/documents`, `/cost-calculator`, `/scholarships`, `/predictors`, `/exams/[id]`, `/privacy`, `/disclaimer`, and `/admin/reports`. `/about-data` explains provenance. Navigation supports English, Hindi and Kannada; translations need human review. Production PWA support includes an explicitly saved offline shortlist and Save-Data image reduction.

New data: `src/data/states/`, `src/data/calendar/`, `src/data/scholarships/`. Required fields are `source_url`, `data_year`, `last_verified_at`, `confidence` and `status`. Verify against a public official notice; leave unknown facts null/pending. Do not infer facts from another state. `data:sync` validates the new records, retains category/state isolation and generates `docs/DATA_COVERAGE.md` plus `TODO_DATA.md`.

Local commands from the repository:

```sh
npm install
npm run data:sync
npm run check:ka-hashes
npm run audit:freshness
npm run release:check
```

For production: `npm run build`, then `npm run start`. Apply reviewed database migrations in the target environment with `npm run db:migrate`; they have not been applied to the live database by this task. Stop local app servers before Prisma generation on Windows if its DLL is locked. Development uses `.next-dev`, production uses `.next`.

Chat parses intents via `src/data/ai/chatIntents.json` and `src/lib/ai/chatParser.ts`, responds naturally to greetings/small talk without claiming verified facts, and uses grounded official/directory/estimate records with strict validation on model-selected IDs. Paid calls are disabled unless a valid daily cap and conservative provider pricing are configured; see `docs/AI_SAFETY.md`. No API key is needed for mocked evaluations. Existing non-chat AI endpoints (`/api/careers/ai`, `/api/careers/ai/roadmap`) are outside that budget.

See `docs/OPERATIONS_AND_RELEASE.md`, `docs/FRESHNESS_POLICY.md`, `docs/ADD_NEW_EXAM.md`, `docs/TRANSLATION_REVIEW.md`, `docs/SEO_PERFORMANCE.md` and `docs/EXPANSION_REPORT.md` for release checks, ingestion runbooks, verification limits and remaining external blockers. Tests do not certify data accuracy or legal compliance.
