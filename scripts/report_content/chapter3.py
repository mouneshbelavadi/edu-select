from docx.shared import Pt
from .helpers import (
    add_chapter_title, add_heading_1, add_heading_2,
    add_body_paragraph, add_bullet_point, add_styled_table
)

def render_chapter_3(doc):
    add_chapter_title(doc, "3", "SYSTEM REQUIREMENTS AND ANALYSIS")

    add_heading_1(doc, "3.1 Functional Requirements Specification")
    add_body_paragraph(
        doc,
        "The functional requirements of EduSelect define the specific behaviors, computations, and services the platform executes "
        "to satisfy the diverse information needs of students, parents, and administrative evaluators. These requirements are categorized "
        "into twelve core functional modules (FR1 through FR12):"
    )

    fr_items = [
        ("FR1: 455 Engineering Colleges Discovery & Multi-Faceted Filtering",
         "The system shall provide a high-performance directory of 455 real engineering colleges covering all 28 Indian States. "
         "Users shall be able to filter institutes by State, City, Management Type (Government, Private, Deemed), Course Branch (e.g., CSE, ECE, ME), "
         "and maximum Annual Tuition Fee. By default, records shall be sorted by official NIRF 2025 engineering rank, with unranked institutes clearly labeled."),
        
        ("FR2: Deterministic KCET 2026 Composite-Score Rank Predictor",
         "The system shall accept student marks across KCET (Physics, Chemistry, Maths out of 180) and Board PCM (Physics, Chemistry, Maths out of 300). "
         "It shall compute a normalized 50:50 composite score and interpolate an estimated rank bracket across 1,218 historical cutoff records. "
         "The engine shall support quota adjustments across 7 categories (GM, Category-1, 2A, 2B, 3A, 3B, SC, ST) and horizontal reservations (Rural 15%, Kannada Medium 5%), "
         "classifying college chances into High Chance (<=85%), Moderate Chance (<=112%), and Dream / Ambitious (<=135%)."),

        ("FR3: Karnataka DPUE Pre-University Colleges Directory",
         "The system shall provide an indexed directory of 6,417 Pre-University colleges across 32 educational districts in Karnataka. "
         "It shall support filtering by District, Management Category (Government, Aided, Unaided), and Stream Combinations (Science: PCMB, PCMC; Commerce: EBAC; Arts: HEPS)."),

        ("FR4: Karnataka Medical & Allied Health Seats Directory",
         "The system shall catalogue 1,638 health sciences colleges across 11 disciplines: Medical (MBBS - 70), Dental (BDS - 39), Pharmacy (274), "
         "Nursing (681), Physiotherapy (118), AYUSH (122), Allied Health (231), Naturopathy & Yoga (16), Agriculture (47), Veterinary (6), and Architecture (34). "
         "Each institute shall display KEA approved seat intake and government vs. private seat ratio breakdowns."),

        ("FR5: Technical & Professional Pathways Matrix",
         "The system shall maintain an interactive matrix of 14 Karnataka state vocational and degree pathways (6 DTE Polytechnic Diplomas, "
         "3 PMB Paramedical Diplomas, and 5 Post-PUC Degree Pathways), detailing entrance eligibility, duration, DCET lateral entry routes, "
         "and 3-tier salary bands (Fresher, Mid-Career, Senior)."),

        ("FR6: Relational Career Explorer & Dynamic SSG Roadmaps",
         "The system shall provide a multi-tier career navigation engine comprising 108 pathways, 98 entrance exams, 31 engineering branches, "
         "28 graduate degrees, and 44 government jobs. The platform shall pre-render 211 dynamic career detail routes (/careers/[kind]/[id]) "
         "via Static Site Generation (SSG), offering 4-phase milestone roadmaps, syllabus overviews, and fee bands."),

        ("FR7: Hallucination-Guarded AI Career Counsellor",
         "The system shall deliver conversational and structured career guidance powered by Google Gemini AI (v1beta API). The engine shall: "
         "(a) detect and reject non-educational queries (programming code generation, general trivia) with a standard scope restriction; "
         "(b) inject a verified candidate catalogue into the model prompt; (c) enforce National Medical Commission (NMC) regulations (MBBS requires Biology); "
         "(d) execute a post-generation whitelist ID validation filter; and (e) automatically fall back to 12 curated deterministic counseling trees if the API is unreachable."),

        ("FR8: Multi-College Side-by-Side Comparison Matrix",
         "The system shall allow users to select up to 4 engineering colleges and render an interactive side-by-side comparison matrix evaluating NIRF ranks, "
         "tuition fees, median placement packages, top recruiters, accreditation, and branch seat counts. An isolated medical compare dock shall operate independently."),

        ("FR9: Authenticated User Saved & Bookmark Store",
         "The system shall allow authenticated students to bookmark colleges and save multi-college comparison boards. Bookmarks shall be persisted "
         "to Neon PostgreSQL (SavedCollege and SavedComparison models) via Prisma ORM, with an in-memory fallback for local development."),

        ("FR10: Administrative CMS Portal & Runtime Override Engine",
         "The system shall provide a protected administrative portal (/admin) secured by Role-Based Access Control (RBAC). "
         "Administrators shall be able to update college metadata dynamically. Edits shall persist to the CollegeOverride table in Neon PostgreSQL "
         "and merge dynamically with static catalogue records using a 1.5-second timeout circuit breaker."),

        ("FR11: 24/7 Telegram Admissions Chatbot Integration",
         "The system shall operate an asynchronous Telegram messaging bot (@EDUSELECTADVISOR_BOT) responding to slash commands: "
         "/start, /help, /cutoff [rank] [cat], /roadmap [stream], /colleges [query], and /counsel [query], supporting low-bandwidth mobile users."),

        ("FR12: Automated Pre-Deploy Integrity Verification Suites",
         "The system shall incorporate an automated verification script (scripts/verify-all.cjs) executing 10 comprehensive test suites "
         "validating college schema, cutoff matrix sizes, career foreign keys, serverless configuration, zero secret leakage, and Next.js production builds.")
    ]

    for title, desc in fr_items:
        add_bullet_point(doc, desc, bold_prefix=f"{title}: ")

    add_heading_1(doc, "3.2 Non-Functional Requirements Specification")
    add_body_paragraph(
        doc,
        "Non-functional requirements specify the operational quality, security benchmarks, performance criteria, and architectural constraints "
        "governing the EduSelect platform:"
    )

    nfr_items = [
        ("NFR1: Performance & Compilation Benchmarks",
         "All primary directory and landing pages shall achieve a First Contentful Paint (FCP) of under 1.2 seconds on standard 4G connections. "
         "Static Site Generation (SSG) shall compile all 216 static routes in under 90 seconds during CI/CD build cycles."),

        ("NFR2: Zero-Secret Leaks & Client Isolation",
         "Private API keys (GEMINI_API_KEY) and database connection strings (DATABASE_URL) shall remain strictly isolated to server-side execution contexts. "
         "Client components marked with 'use client' shall be blocked from importing @google/genai or referencing process.env secrets. "
         "The codebase must pass an automated regex scanner (AIza...) before deployment."),

        ("NFR3: Reliability & Serverless Resilience",
         "The platform shall achieve 99.9% uptime by leveraging Netlify's globally distributed AWS Lambda serverless edge network. "
         "If the cloud database is temporarily unreachable, directory pages shall continue serving bundled static JSON data without downtime."),

        ("NFR4: Database Connection Pooling & Egress Safety",
         "Database interactions shall utilize PgBouncer connection pooling via Neon's pooled endpoint (port 6543) with sslmode=require. "
         "Runtime queries shall be protected by a 1.5-second Promise.race timeout circuit breaker to prevent cold-start UI locking."),

        ("NFR5: Sliding-Window Rate Limiting",
         "All AI counseling endpoints shall enforce in-memory sliding-window rate limits (40 requests/minute for authenticated users; "
         "20 requests/minute per IP address for anonymous visitors), returning HTTP 429 Too Many Requests when thresholds are exceeded."),

        ("NFR6: Responsive & Accessible Interface",
         "The web interface shall adhere to responsive design principles, providing seamless usability across smartphones, tablets, and desktop viewports. "
         "The design shall use a clean white professional theme with high-contrast typography, avoiding dark-mode eye strain during daytime academic evaluation."),

        ("NFR7: Statutory & Legal Compliance",
         "The platform shall strictly comply with official National Medical Commission (NMC) regulations, KEA counseling rules, and AICTE norms. "
         "It shall never claim partnerships with government bodies or present unofficial data as legally binding."),

        ("NFR8: Data Transparency & Honesty",
         "All estimated tuition fee and salary figures shall be explicitly labeled with 'Est.' badges. Unrated or unranked colleges shall be cleanly "
         "designated as 'Unranked' rather than assigned misleading synthetic averages.")
    ]

    for title, desc in nfr_items:
        add_bullet_point(doc, desc, bold_prefix=f"{title}: ")

    add_heading_1(doc, "3.3 Hardware Requirements")
    add_body_paragraph(
        doc,
        "The hardware specifications required for local development, production serverless hosting, and client end-user access are summarized in Table 3.1."
    )

    # Table 3.1: Hardware Requirements
    add_heading_2(doc, "Table 3.1: Hardware Requirements for Development, Deployment, and Clients")
    hw_headers = ["Environment", "Minimum Hardware Specification", "Recommended Production Specification"]
    hw_data = [
        ["Local Development Workstation", "x86_64 / ARM64 Dual-Core CPU (2.0 GHz), 8 GB RAM, 10 GB SSD Storage", "Intel Core i7 / AMD Ryzen 7 (8 Cores), 16 GB DDR4 RAM, 512 GB NVMe SSD"],
        ["Production Serverless Host (Netlify)", "AWS Lambda Execution Environment, 1 vCPU, 1024 MB Execution Memory", "Multi-Region Edge Nodes, 1024 MB Serverless Function Memory, 26s Function Timeout"],
        ["Cloud Database Host (Neon)", "Serverless PostgreSQL Compute, 0.25 vCPU (Scale-to-Zero)", "Autoscaling Compute (0.25 to 2 vCPU), 4 GB RAM, Multi-AZ High Availability Storage"],
        ["Client End-User Device", "Smartphone / PC with Modern Web Browser (Chrome 90+, Safari 14+), 2 GB RAM", "4G / 5G / Broadband Internet Connection, 1080p Display Resolution, 4 GB RAM"]
    ]
    add_styled_table(doc, hw_headers, hw_data, col_widths=[1.5, 2.3, 2.4])

    add_heading_1(doc, "3.4 Software Requirements and Environment")
    add_body_paragraph(
        doc,
        "The complete software runtime dependencies and development tools powering EduSelect are detailed in Table 3.2."
    )

    # Table 3.2: Software Requirements
    add_heading_2(doc, "Table 3.2: Software Requirements and Framework Dependencies")
    sw_headers = ["Software Component", "Specification / Package Name", "Production Version", "Purpose in EduSelect"]
    sw_data = [
        ["Operating System", "Microsoft Windows 11 / Linux (Ubuntu 22.04 LTS)", "64-bit", "Host operating system for development and CI/CD pipelines"],
        ["Runtime Environment", "Node.js (Active LTS)", "v20.x / v24.x LTS", "Underlying JavaScript/TypeScript serverless execution engine"],
        ["Web Framework", "Next.js (App Router)", "14.2.15", "Full-stack framework powering SSR, SSG static routes, and API endpoints"],
        ["Core Language", "TypeScript", "5.x", "Static type safety across schemas, API requests, and data models"],
        ["Database Engine", "PostgreSQL (Neon Serverless)", "PostgreSQL 16", "Serverless cloud relational database with PgBouncer connection pooling"],
        ["ORM Tool", "Prisma ORM", "5.22.0", "Database modeling, type-safe query generation, and migration management"],
        ["Authentication", "NextAuth.js", "4.24.15", "Secure JWT session cookies and credential validation"],
        ["Password Encryption", "bcryptjs", "2.4.3", "Salted hashing (10 rounds) for student and administrator passwords"],
        ["Styling Framework", "Tailwind CSS", "3.4.1", "Utility-first CSS styling enforcing a clean professional white theme"],
        ["AI SDK", "@google/genai", "2.27.0", "Official Google AI Studio SDK interfacing with Gemini 2.5 Flash / 1.5 Flash-8B"],
        ["Validation Library", "Zod", "3.23.8", "Strict schema validation for incoming POST API payloads and request parameters"]
    ]
    add_styled_table(doc, sw_headers, sw_data, col_widths=[1.3, 1.8, 1.1, 2.0])

    add_heading_1(doc, "3.5 Feasibility Study")
    add_body_paragraph(
        doc,
        "A rigorous feasibility study was conducted prior to implementation to evaluate the viability of the EduSelect platform across four key dimensions:"
    )
    add_bullet_point(
        doc,
        "Technical Feasibility: The platform utilizes modern, mature technologies (Next.js 14, TypeScript, Prisma, Neon PostgreSQL) that possess extensive industry documentation and proven stability. Static Site Generation (SSG) compiles 211 career routes into immutable HTML, reducing server load to near zero. Serverless functions on Netlify automatically scale to handle burst counseling traffic during state exam result days.",
        bold_prefix="1. "
    )
    add_bullet_point(
        doc,
        "Economic Feasibility: EduSelect operates under an ultra-low-cost serverless architecture. By leveraging Neon's free serverless PostgreSQL tier (scale-to-zero when idle), Netlify's free edge hosting tier, and Google Gemini's economical developer tier (gemini-1.5-flash-8b at $0.0375/1M input tokens, free up to 15 RPM), the platform incurs essentially ₹0 operating costs during standard usage. This makes perpetual open-access student service entirely sustainable.",
        bold_prefix="2. "
    )
    add_bullet_point(
        doc,
        "Operational Feasibility: The system requires zero specialized client software—students access the portal through standard web browsers on mobile phones or through the Telegram messaging app. The interface is intuitive, requiring no technical training.",
        bold_prefix="3. "
    )
    add_bullet_point(
        doc,
        "Legal and Statutory Feasibility: The platform strictly adheres to Indian educational regulations. All college cutoff data is derived from official public government notifications (KEA UGCET, DPUE Karnataka, NMC). The platform includes transparent disclaimers stating that predictions are based on historical cutoffs and advising students to cross-verify with official counseling notifications.",
        bold_prefix="4. "
    )

    doc.add_page_break()
