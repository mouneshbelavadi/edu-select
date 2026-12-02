# Translation review

All Hindi (`hi`) and Kannada (`kn`) strings in `src/lib/i18n/dictionaries.ts` and `additional.ts` are AI-assisted drafts. **None has been reviewed by a human translator.** English remains the source language. Do not describe these translations as certified or official.

Coverage: navigation and actions; home headings, educational levels, descriptions, career groups and roadmap text; state guide headings; calculator labels, results and assumptions; checklist labels, warnings and printing. Official source content, institution/state names, exam names, acronyms, stored facts, numbers and URLs are retained. Other site areas, image descriptions, error messages and the offline utility currently fall back to English. The offline heading identifies all three languages.

The small client provider is compatible with server-rendered App Router pages. English renders on the server; the saved local choice is restored after hydration, so a brief English render is expected. Choice persists in this browser, synchronizes across tabs and updates the document language. If storage is blocked, switching still works for the current page session. No translated route copies or hreflang claims are created.

Human review required before promotion:

- Review every dictionary entry with native Hindi and Kannada readers. Check formal education terminology and regional understandability, particularly domicile, equivalence, reservation, lateral entry, loan principal and reducing-balance EMI.
- Confirm the warnings retain uncertainty and do not imply eligibility, admission, official endorsement or a guaranteed scholarship.
- Keep source acronyms and numbers unchanged. Test longer labels on 320px screens, at 200% text size, in printed checklists and with a screen reader.
- Review fallback coverage: institution facts and official notices should only be translated in a separate, sourced editorial process. Source links must continue to open the original notice.
- Record reviewer, date, locale and reviewed keys in this file. Until then, status for both locales remains **pending human review**.

## Offline and low-data behavior

`/manifest.webmanifest` and local PNG icons support installation on compatible HTTPS browsers. The production service worker caches only the offline page, its script and icons. APIs, authenticated pages and RSC payloads are never cached. Browsers choose when to offer installation; no install prompt is forced.

On `/saved`, signed-in students explicitly save a device copy containing only college names, cities and slugs. No account identifiers, scores, email, fees or session data are in this copy. It is visible to anyone using the browser, remains until explicitly deleted, and is not silently refreshed. The UI offers deletion and an offline preview; the navigation sign-out action also clears it. No snapshot is created without clicking Save. Closing a tab does not delete an opted-in copy.

The offline page works after one successful online service-worker installation. It shows the last saved copy and its timestamp, with links requiring reconnection. Storage failure and malformed data have explicit states. It does not make AI, reports or live admissions dates available offline.

Requests with `Save-Data: on` replace local/optimized decorative images with a tiny local placeholder. A cookie and the browser connection preference disable animations. No new external font or image download is added for these locales. The offline cache stays limited to a few small static assets.
