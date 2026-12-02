# SEO and performance checks

The sitemap includes all 36 state guides, engineering college detail URLs, career detail URLs and exam detail URLs, plus the process-tool routes. It does not fabricate modification dates. Robots excludes private/admin/API routes; robots is not an access-control mechanism. State, college, career, exam and tool pages have descriptive metadata and canonical URLs. College EducationalOrganization JSON-LD contains only the displayed name and canonical URL, with no ratings, fees, admission claims or government affiliation. JSON serialization escapes script delimiters.

Mobile Lighthouse runs against a local production build using headless Edge on 2026-12-02:

- Home: performance 87, accessibility 96, SEO 100 initially; accessibility 100 after correcting the directory-label contrast.
- `/states`: performance 100, accessibility 100, SEO 100.
- R. V. College of Engineering detail: performance 82, accessibility 96, SEO 100 initially. Muted slate labels were darkened; a second run identified two emerald labels, which were also darkened. Final Lighthouse accessibility retest: 100.

These are local lab observations, not field Core Web Vitals or a guarantee of production scores. The college page still loads profile data through the existing client/API flow; improving that architecture is deferred. No additional production dependency was added for Lighthouse. Initial runs that stalled were replaced with bounded 20-second load waits.

Commands (with the app running): `npx lighthouse http://localhost:3000/ --chrome-flags="--headless" --only-categories=performance,accessibility,seo`; repeat for `/states` and a real college URL. Edge was supplied through `CHROME_PATH` on this Windows machine. Production TLS, CDN caching and deployed network performance still require deployment checks.

Zero-result searches emit a bounded JSON server-log event with query and domain only. Likely contact details, URLs, long numeric identifiers and overly long queries are dropped; no IP, account or session is attached. This is a conservative filter, not guaranteed anonymization of arbitrary text. Logs are capped per process and hour. Operators must limit log access and retention and review the privacy notice. No search log table or database migration is required.
