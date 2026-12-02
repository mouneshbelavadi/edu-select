# EduSelect — Higher Education & Career Discovery Platform

**Live Platform:** `careers.vtuadda.com`  
**Stack:** Next.js 14 (App Router) · TypeScript · Tailwind CSS · Prisma ORM · Neon PostgreSQL · Google Gemini 2.5 Flash

EduSelect is a structured higher-education discovery, cutoff prediction, and career-planning platform for Indian students and parents (from Class 10 and PUC/12th through Polytechnic, Engineering, Medical, Management, and Postgraduate paths).

---

## 1. Core Features

| Module | Route / API | What It Does |
| :--- | :--- | :--- |
| **Engineering Directory** | `/colleges`, `/states`, `/api/colleges` | Browse & filter **455** accredited engineering colleges across **28 states** by NIRF 2025 rank, fees, type, exams, and branches. |
| **Medical & Allied Health** | `/medical-allied-health`, `/api/medical-colleges` | Explore **1,548** Medical/Dental/Pharmacy/Nursing/AYUSH/Physio/Allied Health seats + **34** Architecture + **53** Agriculture & Veterinary institutes with Govt vs. Private seat breakdowns. |
| **PU Colleges Directory** | `/puc-colleges`, `/api/puc-colleges` | Filter **6,417** Karnataka DPUE Pre-University colleges across **32 districts** by Science, Commerce, Arts, and management type. |
| **Unified Institutions API** | `/api/institutions` | Category-isolated, state-wise query endpoint supporting all current & upcoming categories (`engineering`, `medical`, `puc`, `bba`, `mba`, `architecture`, `agriculture-veterinary`, `arts-science-commerce`, `polytechnic`, `law`). |
| **KCET 2026 Predictor** | `/kcet-2026-predictor` | Applies the statutory 50:50 Board + CET normalization across **1,218** branch cutoffs and Karnataka reservation categories (`GM`, `1`, `2A`, `2B`, `3A`, `3B`, `SC`, `ST`, `Rural`, `Kannada`). |
| **College Comparison** | `/compare`, `/api/colleges/compare` | Side-by-side comparison of up to 4 colleges (NIRF rank, fees, courses, placements). |
| **Career Explorer & Pathways** | `/careers`, `/pathways`, `/api/careers` | **108** education pathways, **31** engineering branches, **98** entrance exams, **44** govt jobs (7th CPC pay), and **14** state diploma/degree tracks. |
| **AI Counsellor & Telegram Bot** | `/ai-counsellor`, `/telegram`, `/api/ai/chat` | Gemini 2.5 Flash counselor grounded strictly in verified platform datasets (prevents hallucinated colleges/cutoffs). |
| **Admin Portal** | `/admin` | Protected admin dashboard (`NextAuth.js` + `CollegeOverride` in PostgreSQL). |

---

## 2. Reorganized, Clash-Proof Data Architecture

All institution data is strictly partitioned by **Category → State** inside `src/data/institutions/` so adding new state-wise categories never overwrites or clashes with existing data:

```text
src/data/
├── institutions/
│   ├── registry.json                     # Auto-generated manifest of all categories, states & counts
│   ├── engineering/                      # 455 colleges across 28 state files (karnataka.json, maharashtra.json, ...)
│   ├── medical/                          # Health Sciences only (karnataka.json: 1,548 Medical/Dental/Pharma/Nursing/AYUSH/AHS)
│   ├── puc/                              # Pre-University colleges (karnataka.json: 6,417 DPUE colleges)
│   ├── architecture/                     # Separated Architecture colleges (karnataka.json: 34)
│   ├── agriculture-veterinary/           # Separated Agriculture & Veterinary colleges (karnataka.json: 53)
│   ├── bba/                              # Ready for state-wise BBA colleges (_template.example.json included)
│   ├── mba/                              # Ready for state-wise MBA colleges (_template.example.json included)
│   ├── arts-science-commerce/            # Ready for B.Com / B.Sc / B.A. / BCA colleges
│   ├── polytechnic/                      # Ready for DTE Diploma / Polytechnic colleges
│   └── law/                              # Ready for LLB / Legal Studies colleges
├── cutoffs/
│   └── karnataka-kcet-2026.json          # 1,218 UGCET cutoffs (state-tagged)
├── careers/                              # Relational career pathways, exams, branches, govt jobs, taxonomy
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

# Run full pre-deploy verification + Next.js production build
npm run verify:all

# Run the 500-case deterministic logic & dataset test suite
npm run test:500

# Start local development server
npm run dev
```

Copy `.env.example` to `.env.local` and configure `DATABASE_URL`, `DIRECT_URL`, `NEXTAUTH_SECRET`, and optionally `GEMINI_API_KEY` and `TELEGRAM_BOT_TOKEN`.


## All-India expansion — current verification status (2 December 2026)

This section supersedes earlier claims that all records, cutoffs or salary bands are verified. Legacy institution/cutoff data remains unverified, and the KCET model is a compatibility estimate, not an officially verified formula.

New routes: `/states/[slug]` (36 guides), `/calendar` and `/calendar/export`, `/documents`, `/cost-calculator`, `/scholarships`, `/predictors`, `/exams/[id]`, `/privacy`, `/disclaimer`, and `/admin/reports`. `/about-data` explains provenance. Navigation supports English, Hindi and Kannada; translations need human review. Production PWA support includes an explicitly saved offline shortlist and Save-Data image reduction.

New data: `src/data/states/`, `src/data/calendar/`, `src/data/scholarships/`. Required fields are source_url, data_year, last_verified_at, confidence and status. Verify against a public official notice; leave unknown facts null/pending. Do not infer facts from another state. `data:sync` validates the new records, retains category/state isolation and generates `docs/DATA_COVERAGE.md` plus `TODO_DATA.md`.

Local commands from the repository:

```sh
npm install
npm run data:sync
npm run dev
npm run test:500
npm run test:expansion
npm run test:ai-eval
npm run verify:all
```

For production: `npm run build`, then `npm run start`. Apply reviewed database migrations in the target environment with `npm run db:migrate`; they have not been applied to the live database by this task. Stop local app servers before Prisma generation on Windows if its DLL is locked. Development uses `.next-dev`, production uses `.next`.

Chat uses only verified retrieved facts, with model output restricted to record selection. Paid calls are disabled unless a valid daily cap and conservative provider pricing are configured; see `docs/AI_SAFETY.md`. No API key is needed for mocked evaluations. Existing non-chat AI endpoints are outside that budget.

See `docs/ADD_NEW_EXAM.md`, `docs/TRANSLATION_REVIEW.md`, `docs/SEO_PERFORMANCE.md` and `docs/EXPANSION_REPORT.md` for extension guidance, verification limits and deployment work. Tests do not certify data accuracy or legal compliance.
