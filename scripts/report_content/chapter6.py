from docx.shared import Pt
from .helpers import (
    add_chapter_title, add_heading_1, add_heading_2, add_heading_3,
    add_body_paragraph, add_bullet_point, add_styled_table, add_code_block
)

def render_chapter_6(doc):
    add_chapter_title(doc, "6", "IMPLEMENTATION")

    add_heading_1(doc, "6.1 Technology Stack & Environmental Configuration")
    add_body_paragraph(
        doc,
        "EduSelect is engineered as a modern, full-stack reactive web application utilizing the Next.js 14 App Router architecture. "
        "The complete production technology stack, library versions, and architectural roles are detailed in Table 6.1."
    )

    # Table 6.1: Tech Stack
    add_heading_2(doc, "Table 6.1: Complete Production Technology Stack and Package Versions")
    tech_headers = ["Layer / Component", "Technology / Framework", "Production Version", "Architectural Role & Description"]
    tech_data = [
        ["Web Framework", "Next.js (App Router)", "14.2.15", "Full-stack framework powering React Server Components, API routes, and SSG compilation"],
        ["User Interface", "React / React-DOM", "18.3.1", "Component-based reactive UI rendering with concurrent rendering capabilities"],
        ["Programming Language", "TypeScript", "5.x", "Static type safety across data schemas, API routes, and React component props"],
        ["Database Engine", "Neon Serverless PostgreSQL", "PostgreSQL 16", "Cloud-native serverless relational database with PgBouncer connection pooling"],
        ["Object-Relational Mapping", "Prisma ORM", "5.22.0", "Type-safe database client, schema definitions, and migration automation"],
        ["Styling & Design System", "Tailwind CSS", "3.4.1", "Utility-first responsive styling enforcing a professional academic white theme"],
        ["AI Foundation Model SDK", "@google/genai", "2.27.0", "Official Google AI Studio SDK interfacing with Gemini 2.5 Flash / 1.5 Flash-8B models"],
        ["Authentication Engine", "NextAuth.js", "4.24.15", "Secure JWT session cookie issuance, verification, and credentials provider"],
        ["Password Encryption", "bcryptjs", "2.4.3", "Cryptographic salted hashing (10 rounds) for student and administrator credentials"],
        ["Client State Management", "Zustand", "4.5.5", "Lightweight, unopinionated state management for comparison docks and bookmarks"],
        ["Input Schema Validation", "Zod", "3.23.8", "Runtime validation of incoming API request bodies and query parameters"],
        ["Client Data Fetching", "SWR", "2.2.5", "HTTP cache-invalidation and stale-while-revalidate data synchronization"],
        ["Cloud Deployment Host", "Netlify Serverless", "Node.js 20 LTS", "Serverless edge deployment via @netlify/plugin-nextjs on AWS Lambda"]
    ]
    add_styled_table(doc, tech_headers, tech_data, col_widths=[1.2, 1.6, 1.0, 2.4])

    add_heading_1(doc, "6.2 Module-Wise Codebase Implementation")
    add_body_paragraph(
        doc,
        "The EduSelect codebase is partitioned into cohesive, loosely coupled modules across src/app, src/lib, and src/data:"
    )

    mod_items = [
        ("Engineering Colleges Directory (src/app/colleges)",
         "Implemented in page.tsx and backed by collegeRepository.ts. Renders 455 colleges with multi-faceted filtering (State, City, Type, Branch, Fee max). Implements responsive pagination (12 cards per page), quick search debouncing, and default sorting by official NIRF 2025 engineering rank."),

        ("KCET 2026 Cutoff Predictor (src/app/kcet-2026-predictor)",
         "Implemented as an interactive client component backed by src/lib/kcetPredictor.ts. Provides six input sliders/numeric fields for PCM marks across KCET (out of 180) and Board (out of 300). Calculates composite scores in real-time and dynamically renders matched colleges categorized into High Chance, Moderate Chance, and Dream / Ambitious zones."),

        ("Karnataka DPUE PU Colleges Directory (src/app/puc-colleges)",
         "Renders 6,417 Pre-University colleges from src/data/pucColleges.json. Features district dropdowns covering all 32 Karnataka educational districts, management type badges (Government, Aided, Unaided), and stream combination tags (PCMB, PCMC, EBAC, HEPS)."),

        ("Karnataka Medical & Allied Health Seats (src/app/medical-allied-health)",
         "Catalogues 1,638 health sciences institutes across 11 disciplines from src/data/karnatakaMedicalSeats.json. Displays KEA institution codes, approved annual seat intake, and government vs. private seat distribution bars. Incorporates a dedicated medical comparison dock."),

        ("Technical & Vocational Pathways Matrix (src/app/pathways)",
         "Visualizes 14 state-level career pathways from src/data/careers/karnatakaPathways.json. Outlines DTE Polytechnic Diplomas, PMB Paramedical Diplomas, and Post-PUC degrees with lateral entry eligibility, semester breakdowns, and 3-tier salary bands."),

        ("Career Explorer & Dynamic SSG Roadmaps (src/app/careers)",
         "Implements a 3-step intake filter (Qualification Level, Stream/Branch, RIASEC interest). Dynamically renders 211 static detail pages (/careers/[kind]/[id]) compiled via Next.js generateStaticParams(), presenting 4-phase milestone roadmaps, fee ranges, and entrance exams."),

        ("Hallucination-Guarded AI Counsellor (src/app/ai-counsellor)",
         "Full-duplex chat interface backed by /api/ai/chat. Evaluates queries against the non-educational regex guardrail, injects verified candidate catalogues, enforces NMC medical stream mandates, and provides fallback responses via a 12-branch decision tree."),

        ("College Comparison Matrix (src/app/compare)",
         "Enables up to 4-way side-by-side college evaluation. Compares NIRF ranking, annual tuition fees, median package, highest package, placement percentage, accreditation, and branch seat intake. Enforces strict domain isolation preventing cross-mixing between engineering and medical seats."),

        ("Authenticated Saved & Bookmark Store (src/app/saved)",
         "Persists user bookmarks and saved comparison boards to Neon PostgreSQL (SavedCollege and SavedComparison models) via Prisma ORM, utilizing an in-memory development fallback when offline."),

        ("Admin CMS Portal (src/app/admin)",
         "Protected administrative interface secured by NextAuth JWT role verification. Allows administrators to modify college metadata dynamically. Edits persist to the CollegeOverride table in Neon PostgreSQL and merge with static datasets."),

        ("Telegram Admissions Chatbot (src/app/telegram)",
         "Webhook receiver (/api/telegram/webhook) and standalone polling runner (scripts/run-telegram-bot.mjs) executing bot logic in src/lib/telegram/bot.ts, responding to /cutoff, /roadmap, /colleges, and /counsel commands.")
    ]

    for title, desc in mod_items:
        add_bullet_point(doc, desc, bold_prefix=f"{title}: ")

    add_heading_1(doc, "6.3 Key Code Snippets with Technical Explanations")
    add_body_paragraph(
        doc,
        "The following five code listings represent critical algorithmic and architectural implementations extracted directly from the EduSelect source tree."
    )

    # Snippet 1: KCET 50:50 Normalization
    add_heading_2(doc, "Listing 6.1: KEA 50:50 Composite Normalization & Bracket Calculation")
    add_body_paragraph(
        doc,
        "Listing 6.1 from src/lib/kcetPredictor.ts computes normalized percentages and calculates the KEA 50:50 composite score."
    )
    code_snippet_1 = (
        "// 1. Calculate KCET Percentage (Total 180 Marks)\n"
        "const totalKCET = Math.min(180, Math.max(0, input.physicsKCET + input.chemistryKCET + input.mathsKCET));\n"
        "const kcetPercentage = (totalKCET / 180) * 100;\n\n"
        "// 2. Calculate Board PCM Percentage (Total 300 Marks)\n"
        "const totalBoard = Math.min(300, Math.max(0, input.physicsBoard + input.chemistryBoard + input.mathsBoard));\n"
        "const boardPercentage = (totalBoard / 300) * 100;\n\n"
        "// 3. KEA Composite Score (50% KCET + 50% Board Normalized)\n"
        "const compositeScore = Number(((kcetPercentage * 0.5) + (boardPercentage * 0.5)).toFixed(2));\n\n"
        "// 4. Estimate Historical Rank Bracket with Linear Interpolation\n"
        "if (compositeScore >= 96) {\n"
        "  estimatedRankMin = 1; estimatedRankMax = 350;\n"
        "  predictedRankMedian = Math.round(1 + ((100 - compositeScore) / 4) * 349);\n"
        "} else if (compositeScore >= 92) {\n"
        "  estimatedRankMin = 351; estimatedRankMax = 1200;\n"
        "  predictedRankMedian = Math.round(351 + ((96 - compositeScore) / 4) * 849);\n"
        "}"
    )
    add_code_block(doc, code_snippet_1, "Listing 6.1: KCET Composite Score Normalization (src/lib/kcetPredictor.ts)")

    # Snippet 2: Database Override Merging with Timeout Guard
    add_heading_2(doc, "Listing 6.2: Database Override Merging with 1.5s Timeout Circuit Breaker")
    add_body_paragraph(
        doc,
        "Listing 6.2 from src/lib/collegeRepository.ts executes dynamic merging of administrator overrides from Neon PostgreSQL, "
        "protecting client request cycles with a 1.5-second Promise.race timeout."
    )
    code_snippet_2 = (
        "async function getOverridesMap(): Promise<Map<string, Partial<CollegeDetail>>> {\n"
        "  const now = Date.now();\n"
        "  if (cachedOverridesMap && now - lastOverridesFetchTime < OVERRIDES_CACHE_TTL_MS) return cachedOverridesMap;\n"
        "  const map = new Map<string, Partial<CollegeDetail>>(devOverrides);\n"
        "  if (!process.env.DATABASE_URL) return map;\n\n"
        "  try {\n"
        "    // 1.5s timeout protection so Neon cold starts or pool timeouts never block UI\n"
        "    const queryPromise = db.collegeOverride.findMany();\n"
        "    const timeoutPromise = new Promise<never>((_, reject) =>\n"
        "      setTimeout(() => reject(new Error('CollegeOverride query timeout')), 1500)\n"
        "    );\n"
        "    const overrides = (await Promise.race([queryPromise, timeoutPromise])) as any[];\n"
        "    for (const ov of overrides) map.set(ov.collegeId, ov.data as Partial<CollegeDetail>);\n"
        "  } catch {\n"
        "    // Database unreachable or timeout, gracefully fall back to verified static data\n"
        "  }\n"
        "  cachedOverridesMap = map; lastOverridesFetchTime = now; return map;\n"
        "}"
    )
    add_code_block(doc, code_snippet_2, "Listing 6.2: Resilient Database Merging (src/lib/collegeRepository.ts)")

    # Snippet 3: AI Catalogue Prompt Construction & Scope Restriction
    add_heading_2(doc, "Listing 6.3: AI Scope Restriction & Statutory NMC System Grounding")
    add_body_paragraph(
        doc,
        "Listing 6.3 from src/app/api/ai/chat/route.ts filters non-educational queries and constructs the statutory grounding system prompt."
    )
    code_snippet_3 = (
        "// Detect coding or non-educational queries to enforce student-only counseling scope\n"
        "if (isNonEducationalQuery(message)) {\n"
        "  return NextResponse.json({ reply: SCOPE_RESTRICTION_REPLY, model: 'guardrail', sources: [] });\n"
        "}\n\n"
        "// Statutory System Prompt Grounding in Indian Higher Education Regulations\n"
        "const systemInstruction = `You are EduSelect's expert AI Career & College Counsellor.\n"
        "CRITICAL SCOPE RESTRICTIONS: Answer ONLY educational pathways, admissions, degrees, and cutoffs in India.\n"
        "REFUSE all coding/programming requests, debugging, politics, recipes, or trivia.\n"
        "FACTUAL GROUNDING IN INDIAN HIGHER EDUCATION:\n"
        "1. To become a licensed Doctor (MBBS/BDS): Under NMC regulations, Biology is MANDATORY in Class 11-12 (PCB or PCMB).\n"
        "   Pure PCM without Biology cannot qualify for NEET-UG or MBBS admission.\n"
        "2. KEA KCET Karnataka: Evaluates a 50:50 composite score between KCET and Board PCM marks.\n"
        "3. Never invent nonexistent exams, fees, or cutoffs. Advise checking official notifications.`;"
    )
    add_code_block(doc, code_snippet_3, "Listing 6.3: Scope Guardrail & System Prompt (src/app/api/ai/chat/route.ts)")

    # Snippet 4: Candidate Whitelist Validation & Fallback
    add_heading_2(doc, "Listing 6.4: Candidate Whitelist Validation & Rule Fallback Engine")
    add_body_paragraph(
        doc,
        "Listing 6.4 from src/app/api/careers/ai/route.ts validates returned item IDs against the injected candidate catalogue."
    )
    code_snippet_4 = (
        "const { data: aiOutput } = await generateJson<AiResponsePayload>({\n"
        "  systemInstruction, contents: userPrompt, maxOutputTokens: 4096, thinkingBudget: 0\n"
        "});\n\n"
        "// Hallucination Guard: ensure recommended itemIds actually exist in the sent catalogue\n"
        "const allowedIds = new Set(compactCatalogue.map((c) => c.itemId));\n"
        "const filteredRecommendations = (aiOutput.recommendations || []).filter((r) => allowedIds.has(r.itemId));\n\n"
        "if (filteredRecommendations.length < 2) {\n"
        "  // Less than 2 verified recommendations, automatically invoke deterministic rule engine\n"
        "  return NextResponse.json({\n"
        "    success: true,\n"
        "    data: { fallback: true, model: 'rule-based', ...buildFallbackResponse(candidates, effectiveLevel, question) }\n"
        "  });\n"
        "}"
    )
    add_code_block(doc, code_snippet_4, "Listing 6.4: Whitelist Validation Guard (src/app/api/careers/ai/route.ts)")

    # Snippet 5: In-Memory Sliding-Window IP Rate Limiter
    add_heading_2(doc, "Listing 6.5: In-Memory Sliding-Window IP Rate Limiter")
    add_body_paragraph(
        doc,
        "Listing 6.5 from src/lib/rateLimit.ts implements rate limiting to prevent Denial of Service and API quota exhaustion."
    )
    code_snippet_5 = (
        "const ipRequestMap = new Map<string, number[]>();\n"
        "const WINDOW_MS = 60 * 1000; // 1-minute sliding window\n\n"
        "export function checkRateLimit(key: string, limit: number): { allowed: boolean; resetInSec: number } {\n"
        "  const now = Date.now();\n"
        "  const timestamps = (ipRequestMap.get(key) || []).filter((ts) => now - ts < WINDOW_MS);\n\n"
        "  if (timestamps.length >= limit) {\n"
        "    const oldest = timestamps[0];\n"
        "    const resetInSec = Math.ceil((oldest + WINDOW_MS - now) / 1000);\n"
        "    return { allowed: false, resetInSec: Math.max(1, resetInSec) };\n"
        "  }\n\n"
        "  timestamps.push(now);\n"
        "  ipRequestMap.set(key, timestamps);\n"
        "  return { allowed: true, resetInSec: 0 };\n"
        "}"
    )
    add_code_block(doc, code_snippet_5, "Listing 6.5: Sliding-Window Rate Limiter (src/lib/rateLimit.ts)")

    add_heading_1(doc, "6.4 Database Integration: Neon Serverless PostgreSQL with Prisma")
    add_body_paragraph(
        doc,
        "The relational database layer is hosted on Neon Serverless PostgreSQL. In prisma/schema.prisma, the configuration specifies: "
        "binaryTargets = ['native', 'rhel-openssl-1.0.x', 'rhel-openssl-3.0.x'] to guarantee compatibility with Netlify's AWS Lambda RHEL environment. "
        "Dual database URLs are configured: DATABASE_URL points to the PgBouncer pooled connection endpoint for zero-latency runtime queries, "
        "while DIRECT_URL points to the unpooled PostgreSQL instance for running migration scripts (prisma migrate deploy)."
    )

    add_heading_1(doc, "6.5 Production Deployment on Netlify Platform")
    add_body_paragraph(
        doc,
        "EduSelect is deployed as a serverless production application on Netlify. As declared in netlify.toml, the build command executes "
        "npm run build (which triggers prisma generate followed by next build). Static assets are published from the .next build output directory, "
        "and runtime edge routing is orchestrated by @netlify/plugin-nextjs on Node.js 20. Static Site Generation (SSG) compiles all 216 static routes "
        "during the build cycle, ensuring instantaneous page delivery across global Netlify CDN edge nodes."
    )

    doc.add_page_break()
