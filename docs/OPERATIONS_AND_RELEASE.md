# EduSelect Operations, Verification & Release Runbook

This runbook documents data verification definitions, release gates, ingestion pipelines, moderation workflows, and known production caveats on branch `data/institution-expansion`.

---

## 1. What "Verified" Means in EduSelect

EduSelect tracks evidence at the **field/domain level** (`src/types/provenance.ts`, `src/lib/provenance.ts`) rather than issuing blanket verification claims:

| Tier | Badge Label | Definition | User-Facing Rule |
| :--- | :--- | :--- | :--- |
| `official` | `Official` | Record cites an authoritative statutory/government portal (`sourceUrl`, `officialEvidence`, e.g., NMC, DCI, NCISM, NCH, CoA `ecoa.in`, UGC, NIRF 2025 PDFs, DPUE) with publication/academic year and retrieved/verified date. | Still applies only to the specific verified fields (e.g., recognition, approved intake cycle, or NIRF rank) — **not** unverified tuition fees or placements. |
| `secondary_reference` | `Secondary` | Compiled or community-sourced reference (`wikipedia`, secondary directories, unconfirmed institutional entries) with source attribution or partial metadata. | Shown with a warning to cross-check the institution/counselling authority directly. |
| `estimate_only` | `Estimate` | Derived range or heuristic model (e.g., fee range estimates, KCET 50:50 predictor). | Never presented as an official fee schedule or guaranteed allotment cutoff. |
| `unverified` | `Unverified` | Legacy records lacking source provenance or populated evidence metadata (`25,742 / 26,904` institution records and all `1,218` legacy KCET cutoff rows still fall here for at least primary provenance metadata). | Displayed only with explicit disclosure; missing fields remain `null` / `"Not available"` and are never substituted with `0`. |

---

## 2. Safeguards & Partitioning Rules

1. **28-State Live Isolation:** Runtime datasets in `src/data/institutions/` contain only the **28 Indian States**. Union Territory records are retained in `data-staging/` only and never merged into live state shards.
2. **Frozen Karnataka Datasets:** All 10 files matching `src/data/institutions/*/karnataka.json` (`8,279` records) are frozen and checked against their canonical SHA-256 baseline (`npm run check:ka-hashes` / `scripts/check-karnataka-hashes.cjs`).
3. **Strict BBA Guard:** General BA/BCom/BSc colleges stay inside `arts-science-commerce/`; only BBA/BMS/Management undergraduate colleges belong in `bba/`.
4. **Canonical Branch Translation Layer:** `src/lib/careers/branchCodeMap.json` maps the 68 legacy/source-specific Karnataka `branchCode` aliases to canonical branches while leaving `karnataka.json` raw codes intact.

---

## 3. Authoritative Release Gate (`npm run release:check`)

Run this single command from a clean checkout or after any data/code change (stop any Windows Node process locking port 3000 or Prisma DLLs before running the build step):

```sh
npm run release:check
```

`scripts/release-check.cjs` validates:
1. Frozen Karnataka SHA-256 baseline hashes (`check-karnataka-hashes.cjs`).
2. Strict 28-state schema isolation, zero UT live partitions, unique IDs/slugs, and zero general-degree BBA leaks.
3. Career & branch relational integrity including canonical + mapped Karnataka branch codes (`check-career-data.cjs`).
4. TypeScript typechecking (`npx tsc --noEmit`) and ESLint (`npm run lint`).
5. Deterministic Node test suites (`tests/ingest.test.cjs`, `tests/trust.test.cjs`, `tests/state-profiles.test.cjs`, `tests/student-tools.test.cjs`, `tests/predictors.test.cjs`, `tests/reach.test.cjs`, `tests/career-integrity.test.cjs`, `tests/reports-freshness.test.cjs`, `tests/ai-eval/chat-parser.test.cjs`, `tests/ai-eval/eval.test.cjs`).
6. End-to-end data integrity checks (`node scripts/verify-all.cjs --skip-build`).
7. Data freshness & missing-evidence audit (`node scripts/audit-freshness.cjs --check`, see `docs/FRESHNESS_POLICY.md`).
8. Prisma client generation and Next.js production build (`npm run build`).

The same non-secret verification workflow is configured in `.github/workflows/ci.yml`.

---

## 4. Official Data Ingestion & Regeneration Pipeline

1. **Stage official portal downloads** into `data-staging/<category>/raw/` (or `data-staging/manual-drop/<category>/` for portals requiring interactive captcha/auth) without bypassing CAPTCHAs, logins, or TLS validation.
2. **Normalize per category:** run category fetchers (e.g., `python scripts/ingest/architecture/fetch.py`, `python scripts/ingest/official_nirf_ugc.py`, etc.).
   - Bulk directories that duplicate curated campus naming conventions (e.g., NIRF parent universities, CoA 2026–27 architecture rows, UGC colleges) must emit `"enrichOnly": true` so they enrich matching live records without injecting duplicate rows.
3. **Deduplicate & preview merge:**
   ```sh
   python scripts/ingest/dedupe.py
   npm run ingest:merge -- --dry-run
   ```
   Confirm `skippedKarnataka > 0`, `rejectedCrossCat === 0`, and inspect every candidate flagged as `new` in `data-staging/reports/match-decisions.csv`.
4. **Apply merge, sync runtime indexes, and verify completeness deltas:**
   ```sh
   npm run ingest:merge -- --apply
   npm run data:sync
   python scripts/ingest/report-expansion.py
   npm run check:ka-hashes
   ```
   `npm run data:sync` rebuilds `src/data/institutions/registry.json`, `src/lib/institutions/generatedIndex.ts`, `docs/DATA_COVERAGE.md`, and `TODO_DATA.md`.

---

## 5. Student Correction & Moderation Workflow

1. **Student Submission (`/api/reports`):** Any institution card/detail page exposes **Report Wrong Data** (`src/components/features/ReportWrongData.tsx`) accepting optional verified supporting `evidenceUrl`, validated with Zod (`src/lib/validation/report.ts`) and rate-limited (`ReportRateLimit` table).
2. **Admin Moderation (`/admin/reports`):** Requires an authenticated `ADMIN` NextAuth session. Moderators inspect linked entity pages and submitted evidence URLs, record a `resolutionNote`, and update status (`pending` -> `reviewed` / `resolved` / `dismissed`) via `PATCH /api/admin/reports/[id]`, appending a timestamped `[Moderation ...]` audit line.

---

## 6. Deployment, Migrations & Rollback

1. **Database Migrations:** Apply Prisma schema migrations explicitly during deployment via `npm run db:migrate`. Coding and CI verification runs never mutate a remote production Neon database.
2. **Required Environment Variables:** Copy `.env.example` and configure `DATABASE_URL`, `DIRECT_URL`, `NEXTAUTH_SECRET`, and `NEXTAUTH_URL` (plus optional `GEMINI_API_KEY`, `AI_DAILY_COST_CAP_USD`, `AI_INPUT_USD_PER_MILLION`, `AI_OUTPUT_USD_PER_MILLION`, `TELEGRAM_BOT_TOKEN`, and `TELEGRAM_WEBHOOK_SECRET`).
3. **Rollback:**
   - Static dataset or code regressions: revert cleanly with `git restore` / previous immutable release tag and re-run `npm run data:sync && npm run release:check`.
   - Admin college overrides: stored in PostgreSQL `CollegeOverride` without mutating frozen JSON files; revert overrides in PostgreSQL or via `/admin`.

---

## 7. Honest Assessment: Launch Blockers vs. Future Improvements

### Remaining Pre-Launch / External Data Blockers
- **Unverified Legacy Cutoffs & Fees:** `1,218` KCET 2026 rows and most legacy fee figures lack linked official notification circulars and remain labeled as unverified/historical estimates; the KCET predictor must not be marketed as an official KEA allotment simulator.
- **Unresolved External Portals:** Non-Karnataka AICTE institutional dashboard (`404` JSON API), BCI Law list (`403` blocked), ICAR veterinary/agri portal (TLS chain error), and pan-India UDISE+ `+2` exports require manual browser download into `data-staging/manual-drop/` (documented in `data-staging/MANUAL_DOWNLOAD_CHECKLIST.md`).
- **State Guide Coverage (`31/504` sections verified):** Only limited state sections carry verified official citations across the 28 state profiles; remaining state admissions rules show `Pending` honestly.
- **Native Language Review:** Auto-localized Hindi/Kannada navigation labels (`src/lib/i18n/additional.ts`) still require human native reviewer sign-off (`docs/TRANSLATION_REVIEW.md`).
- **Dependency Major Upgrades (`npm audit --omit=dev`):** `next@14.2.15` and `zod@3.23.8` carry upstream security advisories requiring a planned breaking major bump (`next@16.x`, `zod@4.x`) in a dedicated upgrade window; `xlsx` has no upstream fix and must remain restricted to offline `scripts/` (never imported in `src/`).

### Future / Non-Blocking Improvements
- Server-side SSR/RSC loading for `/colleges/[id]` instead of initial client fetch (improves LCP/SEO).
- Automated quarterly scraper runs with diff reports for NMC/DCI/NCISM/NCH/CoA annual seat renewals.
- Dedicated daily spend caps on legacy non-chat AI endpoints (`/api/careers/ai`, `/api/careers/ai/roadmap`) if exposed at higher public traffic volumes.
