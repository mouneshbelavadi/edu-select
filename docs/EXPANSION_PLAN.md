# All-India expansion

Work on `feat/all-india-expansion`, in the requested phase order. The starting checkout contains an uncommitted category/state data migration; preserve it as a prerequisite, without including unrelated report assets or documentation deletions. Never change environment files or apply migrations to a live database as part of local verification.

1. Trust: optional provenance on legacy institutions/cutoffs, warning-only coverage, reusable badges, validated and rate-limited reports, Prisma migration, authenticated admin list.
2. State profiles: 36 typed and strictly validated profiles with independently sourced sections; missing facts remain null/pending. Karnataka receives the most research. Generate coverage and a field-level verification backlog. Preserve existing listing access.
3. Student tools: verified-only calendar/ICS, printable document checklist, blank-input INR cost/EMI calculator with tests, evidence-based scholarship filtering. Unknown eligibility must never become an eligibility claim.
4. Predictor: config-driven engine only after exact-output regression coverage; expose estimate bands, scaffold other exams without numbers.
5. Language/reach: lightweight en/hi/kn dictionaries, human review list, PWA and offline shortlist, reduced-data support.
6. AI: bounded requests, rate/cost controls, grounded answers, fail-safe fallback and 60 mocked evaluation cases.
7. SEO: metadata, canonical URLs, sitemap/robots, truthful structured data and empty-search tracking.
8. Legal/polish: privacy/disclaimer, README and generated coverage.

After each phase run `npm run data:sync`, `npm run test:500`, and `npm run verify:all` (including production build), fix failures and commit the phase. Add focused behavioral tests for new security and financial logic. Inspect new screens at mobile and desktop widths.

Prioritize phases 1–3. If the available session ends, defer later phases explicitly at a passing, committed boundary. Skip fabricated dates/fees/cutoffs, guessed official URLs, automated bulk scraping, heavy dependencies, translations presented as reviewed, and predictions for exams without verified datasets.

UI direction: students planning admissions primarily on phones. Use the existing light slate/blue vocabulary, clear section headings, quiet dividers, visible provenance and native labelled controls. One column on phones, balanced two/three-column layouts on larger screens; no decorative imagery or animation on process tools.
