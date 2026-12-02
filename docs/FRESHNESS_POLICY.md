# EduSelect Data Freshness & Verification Policy

Every piece of higher-education, counselling, scholarship, and institution data on EduSelect carries an explicit verification tier and review cadence. Missing or stale information stays visibly labelled rather than filled with defaults.

## 1. Review Cadences by Data Class

| Data Class | Dataset / Location | Maximum Freshness Window | Action When Exceeded |
| :--- | :--- | :--- | :--- |
| **Exam Dates & Counselling Rounds** | `src/data/calendar/`, `src/data/states/*.json` (`counseling`, `calendar`) | **30 days** during active admission season; **90 days** off-season | Downgrade UI badge from *Official source checked* to *Earlier cycle / Unverified*; exclude unverified entries from `.ics` calendar exports. |
| **Regulatory Seats & Approvals** | `src/data/institutions/` (`NMC`, `DCI`, `NCISM`, `NCH`, `VCI`, `CoA`, `AICTE`, `BCI`) | **365 days** / current academic cycle | Mark prior-cycle files (e.g. `2025-26` DCI Dental or NCISM Unani/Siddha during `2026-27`) as earlier-cycle in UI banners and `audit-freshness` reports. |
| **State Profiles (18 Sections)** | `src/data/states/*.json` | **180 days** | Highlight `pending` or stale sections on `/states/[slug]` and surface `completeness(profile)/18`. |
| **Scholarships & Financial Aid** | `src/data/scholarships/*.json` | **180 days** | Require explicit official notice re-check for award amount, income ceiling, and deadline before showing verified dates. |
| **Historical Cutoff & Career Guides** | `src/data/cutoffs/`, `src/data/careers/exams.json`, `engineeringBranches.json` | **Annual** | Explicitly tagged `unverified` / `historical_estimate` / `secondary` until line-by-line official verification completes. |
| **Directory Metadata (URLs, Pincodes, Contacts)** | `src/data/institutions/` (non-Karnataka directories) | **365 days** | Track fill percentages transparently in `docs/DATA_COVERAGE.md`; never substitute guesses when `website`/`pincode`/`fees`/`type` are absent. |

## 2. Verification Rules & Evidence Hierarchy

1. **Primary Official Sources:** Statutory regulators (`nmc.org.in`, `dciindia.gov.in`, `ncismindia.org`, `nch.org.in`, `vci.admissions.nic.in`, `coa.gov.in`, `aicte-india.org`, `barcouncilofindia.org`), examination authorities (`nta.ac.in`, `cetonline.karnataka.gov.in`, state CET/DTE portals), and NIC/Gov portals (`scholarships.gov.in`, `nirfindia.org`, `igod.gov.in`).
2. **Secondary Directories:** OpenAlex, Wikidata/Wikipedia, or university aggregator pages may only populate neutral directory metadata with `confidence: "secondary"` and **never** qualify for *Official source checked* status.
3. **Never Guess:** If a field (`fees`, `totalApprovedSeats`, `managementType`, `website`, `pincode`, `phone`, `email`) is not present in the inspected source, it remains `null` or `[]`.
4. **Frozen Ground Truth:** `src/data/institutions/*/karnataka.json` SHA-256 hashes are locked by `npm run check:ka-hashes` and `npm run release:check`; updates occur only through audited official pipeline reviews.

## 3. Running the Automated Freshness Audit

Run the repeatable audit before any release or monthly data review:

```bash
node scripts/audit-freshness.cjs
# Or via release gate:
npm run audit:freshness
```

To inspect machine-readable totals:

```bash
node scripts/audit-freshness.cjs --json
```

## 4. Correction & Review Workflow

1. Students/parents submit field-level corrections with optional official URLs via **Report wrong data** (`POST /api/reports`). PII minimization applies (no Aadhaar/marksheets; IP is SHA-256 bucketed only for rate limiting).
2. Administrators review the queue at `/admin/reports` (authenticated NextAuth `ADMIN` session required), record optional resolution notes and status transitions (`pending` → `reviewed` / `resolved` / `rejected`), and verify linked official evidence before editing datasets or applying a `CollegeOverride` at `/admin`.
3. Accepted institution fixes in static JSON datasets must re-run `npm run data:sync` and `npm run release:check`.
