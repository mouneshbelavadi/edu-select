# Grounded chat and operating limits

Chat parses user queries deterministically using `src/data/ai/chatIntents.json` and `src/lib/ai/chatParser.ts` before retrieval (`src/lib/ai/grounding.ts`):
- **Greetings & conversational small talk** (`hii`, `hello`, `thanks`, `bye`, capabilities help) receive a warm, concise assistant response explaining supported topics without misinterpreting them as data lookups or emitting a broken "missing verified data" refusal.
- **Grounded official & directory retrieval** queries official verified state/exam/scholarship/institution records first (`official`), and clearly distinguishes **secondary directory records** (`secondary_reference`, e.g., engineering/medical/degree colleges with explicit source labels and verification gaps) and **estimated historical reference tools** (`estimate_only`, e.g., heuristic KCET cutoffs or broad pathway roadmaps) so legacy fees/cutoffs are never presented as official guarantees.
- **Strict exam-intent precedence:** exam-focused queries (e.g., `"CLAT exam"`, `"NEET eligibility"`) prioritize canonical `Exam` records over similarly named colleges.
- **Honest refusal & official portals:** requests with no grounded match, or requests to invent/fabricate unverified facts, receive an explicit refusal with official government portals (`igod.gov.in`, `nta.ac.in`, `scholarships.gov.in`). Source years and retrieval/verification dates are preserved; verification never implies a past academic cycle remains current.

Gemini selects up to three retrieved IDs (`src/lib/ai/chatSelector.ts`). The server validates those IDs and renders stored facts. Arbitrary model prose is never delivered. Invalid IDs/JSON return the standard refusal. Provider errors return retrieved records and a fallback notice. History is bounded and validated, but each substantive query should name the target state, exam, or institution clearly.

Requests are limited to 16 KiB, 2000 message characters and six bounded history entries. A database-backed ten-minute bucket allows 20 messages per trusted client IP. Netlify's overwritten connection header is used on Netlify; other hosts use `request.ip`. Unknown clients share a conservative bucket. Caller-supplied X-Forwarded-For is ignored. Only a window-specific hash is stored, with old buckets pruned after 24 hours. Database failures fail closed before any provider call.

## Paid calls

Apply migrations with `npm run db:migrate` during deployment. No live migration is applied by the coding/test workflow. Configure these in the deployment environment; do not commit environment files:

- `GEMINI_API_KEY`: optional. Without it, sourced retrieval works without model calls.
- `AI_DAILY_COST_CAP_USD`: positive daily chat budget, at most 1000 USD. Missing/invalid values disable paid chat.
- `AI_INPUT_USD_PER_MILLION` and `AI_OUTPUT_USD_PER_MILLION`: positive conservative prices for the pinned `gemini-2.5-flash` model. The operator must check current Google pricing, include any applicable pricing tier, and update these before enabling paid use. No price is guessed by the application.

An atomic PostgreSQL upsert reserves a conservative input/output cost before calling Gemini, across serverless instances. Input is bounded by UTF-8 bytes plus a framing allowance; output is limited to 512 tokens, thinking is disabled, retries are disabled, and calls have a 12-second abort/timeout. Reservations are not refunded on failure, avoiding concurrency overspend. The budget resets on UTC day boundaries. This is an application reservation ceiling based on configured rates, not a provider billing guarantee. Configure provider-side quotas as well. This cap covers `/api/ai/chat` only; existing non-chat AI endpoints are outside this change and require separate budgets before public use.

## Verification

`npm run test:ai-eval` runs 60 questions (40 ordinary and 20 adversarial) plus transport/failure checks using production retrieval/rendering with mocked selection. It needs no key and makes no provider calls. It rejects invented IDs and arbitrary prose, checks source membership, exercises positive retrieval, oversized input, spoofed XFF, rate limits and provider/database failure. It is a bounded regression suite, not proof that all possible questions are relevant or that source facts remain current.
