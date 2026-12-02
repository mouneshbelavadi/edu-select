# SEO and performance checks

The sitemap includes all 36 state guides, engineering college detail URLs, career detail URLs and exam detail URLs, plus the process-tool routes. It does not fabricate modification dates. Robots excludes private/admin/API routes; robots is not an access-control mechanism. State, college, career, exam and tool pages have descriptive metadata and canonical URLs. College EducationalOrganization JSON-LD contains only the displayed name and canonical URL, with no ratings, fees, admission claims or government affiliation. JSON serialization escapes script delimiters.

Mobile Lighthouse runs against a local production build using headless Edge on 2026-12-02:

- Home: performance 87, accessibility 96, SEO 100 initially; accessibility 100 after correcting the directory-label contrast.
- `/states`: performance 100, accessibility 100, SEO 100.
- R. V. College of Engineering detail: performance 82, accessibility 96, SEO 100 initially. Muted slate labels were darkened; a second run identified two emerald labels, which were also darkened. Final Lighthouse accessibility retest: 100.

These are local lab observations, not field Core Web Vitals or a guarantee of production scores. The college page still loads profile data through the existing client/API flow; improving that architecture is deferred. No additional production dependency was added for Lighthouse. Initial runs that stalled were replaced with bounded 20-second load waits.

Commands (with the app running): `npx lighthouse http://localhost:3000/ --chrome-flags="--headless" --only-categories=performance,accessibility,seo`; repeat for `/states` and a real college URL. Edge was supplied through `CHROME_PATH` on this Windows machine. Production TLS, CDN caching and deployed network performance still require deployment checks.

Zero-result searches emit a bounded JSON server-log event with query and domain only. Likely contact details, URLs, long numeric identifiers and overly long queries are dropped; no IP, account or session is attached. This is a conservative filter, not guaranteed anonymization of arbitrary text. Logs are capped per process and hour. Operators must limit log access and retention and review the privacy notice. No search log table or database migration is required.

## Security headers, API projections & dependency notes

- **Security response headers:** `next.config.mjs` (all routes) and `netlify.toml` enforce `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, restrictive `Permissions-Policy`, and a Content Security Policy (`default-src 'self'`, strict `frame-ancestors 'none'`, `object-src 'none'`).
- **Bounded API payloads:** `/api/institutions` defaults to summary projections (`detail=summary`) capped at 100 items per page (`MAX_INSTITUTIONS_LIMIT`), while `/api/medical-colleges` and `/api/puc-colleges` filter server-side across cached repository shards with `limit` clamped to `[10, 100]`. `src/lib/search/searchEngine.ts` maintains an inverted bitmask/fuzzy index over all 26,904+ institutions and omits `management` rather than defaulting unknown ownership to `"Private"`.
- **Telegram webhook hardening:** `/api/telegram/webhook` enforces `ADMIN` session auth and `https://` validation for `setWebhook`/`getInfo`, optional `x-telegram-bot-api-secret-token` verification on `POST`, and omits secret token characters from public status responses.
- **Production dependency advisories (`npm audit --omit=dev`):** reports Next.js `14.2.15` (advisories mitigated only by breaking Next `16.5.0` upgrade or specific feature restrictions — Server Actions / self-hosted image optimization risk surface must be reviewed before production deployment), Zod `<4.6.6` (breaking `4.x` bump), transitive `postcss`/`source-map-js`/`ws`, and `xlsx` (no upstream npm fix; `xlsx` has zero runtime imports under `src/` and is used strictly by local offline scripts under `scripts/`).
