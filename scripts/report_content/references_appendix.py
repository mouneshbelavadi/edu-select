from docx.shared import Pt
from .helpers import (
    add_chapter_title, add_heading_1, add_heading_2,
    add_body_paragraph, add_bullet_point, add_code_block
)

def render_references_and_appendix(doc):
    # ========================================================
    # REFERENCES (IEEE STYLE)
    # ========================================================
    p_ref = doc.add_paragraph()
    p_ref.paragraph_format.space_before = Pt(24)
    p_ref.paragraph_format.space_after = Pt(12)
    r_rf = p_ref.add_run("REFERENCES")
    r_rf.font.name = 'Times New Roman'
    r_rf.font.size = Pt(16)
    r_rf.font.bold = True

    references = [
        "[1] National Institutional Ranking Framework (NIRF), \"Methodology for Ranking of Academic Institutions in India,\" Ministry of Education, Government of India, New Delhi, Tech. Rep. NIRF-ENGG-2024, 2024.",
        "[2] Karnataka Examinations Authority (KEA), \"UGCET Information Bulletin: Rules, Regulations & Seat Allotment Procedures for Professional Courses,\" Government of Karnataka, Bengaluru, 2024.",
        "[3] National Medical Commission (NMC), \"Undergraduate Medical Education Board: Eligibility Criteria for NEET-UG & Minimum Standards of Medical Education,\" The Gazette of India, Extraordinary, Part III, Section 4, New Delhi, June 2023.",
        "[4] Ministry of Human Resource Development, \"National Education Policy (NEP) 2020: Transformative Reforms in Higher Education and National Credit Framework (NCrF),\" Government of India, New Delhi, 2020.",
        "[5] J. L. Holland, \"Making Vocational Choices: A Theory of Vocational Personalities and Work Environments,\" 3rd ed., Odessa, FL: Psychological Assessment Resources, 1997.",
        "[6] Z. Ji, N. Lee, R. Frieske, T. Yu, D. Su, Y. Xu, E. Ishii, Y. J. Bang, A. Madotto, and P. Fung, \"Survey of Hallucination in Natural Language Generation,\" ACM Computing Surveys, vol. 55, no. 12, pp. 1-38, Mar. 2023.",
        "[7] All India Council for Technical Education (AICTE), \"Approval Process Handbook (2024-2027): Norms and Requirements for Technical Institutions,\" AICTE, New Delhi, 2024.",
        "[8] Next.js Engineering Team, \"Next.js 14 Documentation: App Router, Server Components, and Static Site Generation,\" Vercel Inc., 2024. [Online]. Available: https://nextjs.org/docs",
        "[9] Prisma ORM Contributors, \"Prisma Documentation: Type-Safe Database Client, Relations, and Migration Workflows,\" Prisma Data Inc., 2024. [Online]. Available: https://www.prisma.io/docs",
        "[10] Google AI, \"Google Gen AI SDK for Node.js and Developer API Specification (v1beta),\" Google LLC, 2024. [Online]. Available: https://ai.google.dev/docs",
        "[11] Neon Technical Team, \"Serverless Postgres Architecture: Separation of Storage and Compute, Scale-to-Zero, and Connection Pooling,\" Neon Inc., 2024. [Online]. Available: https://neon.tech/docs",
        "[12] NextAuth.js Community, \"NextAuth.js Documentation: Authentication and Session Management for Next.js,\" 2024. [Online]. Available: https://next-auth.js.org",
        "[13] Department of Pre-University Education (DPUE), \"Pre-University College Directory and Stream Affiliations in Karnataka,\" Government of Karnataka, Bengaluru, 2024.",
        "[14] World Federation for Medical Education (WFME), \"NMC Recognition Status: Global Portability for Indian Medical Graduates,\" WFME Secretariat, Ferney-Voltaire, France, 2023.",
        "[15] National Board of Accreditation (NBA), \"Washington Accord: International Agreement for Professional Engineering Degrees,\" NBA India, New Delhi, 2024."
    ]

    for ref in references:
        p = doc.add_paragraph()
        p.paragraph_format.line_spacing = 1.25
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.left_indent = Pt(24)
        p.paragraph_format.first_line_indent = Pt(-24)
        r = p.add_run(ref)
        r.font.name = 'Times New Roman'
        r.font.size = Pt(11)

    doc.add_page_break()

    # ========================================================
    # APPENDIX
    # ========================================================
    p_app = doc.add_paragraph()
    p_app.paragraph_format.space_before = Pt(24)
    p_app.paragraph_format.space_after = Pt(6)
    r_ap = p_app.add_run("APPENDIX")
    r_ap.font.name = 'Times New Roman'
    r_ap.font.size = Pt(16)
    r_ap.font.bold = True

    add_heading_1(doc, "Appendix A: Sample API Request and Response Payloads")
    add_body_paragraph(
        doc,
        "The following payload illustrates a real-time request and hallucination-guarded response from the AI Counsellor chat API (/api/ai/chat)."
    )

    api_payload_sample = (
        "// POST /api/ai/chat - Request Body\n"
        "{\n"
        "  \"message\": \"Can I become a doctor if I took PCM in 12th?\",\n"
        "  \"history\": []\n"
        "}\n\n"
        "// Response Payload (HTTP 200 OK - Model: guardrail / rule-based)\n"
        "{\n"
        "  \"success\": true,\n"
        "  \"model\": \"rule-based\",\n"
        "  \"reply\": \"### 🩺 Can You Become a Doctor with PCM?\\n\\n"
        "**Short Answer:** **No, not with pure PCM.** Under National Medical Commission (NMC) regulations in India:\\n\\n"
        "1. **Mandatory Biology Prerequisite:** To appear for **NEET-UG** and secure an **MBBS, BDS, or AYUSH** seat, "
        "a candidate **must have studied Biology or Biotechnology**, along with Physics, Chemistry, and English in Class 11 and 12.\\n"
        "2. **The Direct Solution:** If you are in Class 10: Choose Science - PCB or Science - PCMB.\\n"
        "3. **If You Already Passed 12th with PCM:** Under recent NMC relaxations, candidates can take **Biology as an additional subject** "
        "through a recognized board (NIOS) to qualify for NEET-UG.\\n"
        "4. **Allied Tech Options:** Biomedical Engineering (B.Tech), Bioinformatics.\",\n"
        "  \"sources\": [\n"
        "    { \"title\": \"Science - PCB (Medical)\", \"url\": \"/careers/pathway/a-pcb\", \"type\": \"Pathway\" },\n"
        "    { \"title\": \"Science - PCMB (Dual Stream)\", \"url\": \"/careers/pathway/a-pcmb\", \"type\": \"Pathway\" },\n"
        "    { \"title\": \"Medical & Allied Health Directory (1,638+ Colleges)\", \"url\": \"/medical-allied-health\", \"type\": \"Colleges\" }\n"
        "  ]\n"
        "}"
    )
    add_code_block(doc, api_payload_sample, "Listing A.1: Sample /api/ai/chat JSON Interaction Payload")

    add_heading_1(doc, "Appendix B: Complete Project Directory Tree")
    add_body_paragraph(
        doc,
        "The organizational directory structure of the EduSelect repository is mapped below:"
    )

    tree_str = (
        "edu-select/\n"
        "├── .env.example                 # Template for 9 production variables\n"
        "├── netlify.toml                 # Netlify deployment configuration (@netlify/plugin-nextjs)\n"
        "├── package.json                 # Dependency manifests (Next.js 14, React 18, Prisma 5)\n"
        "├── prisma/\n"
        "│   ├── schema.prisma            # Relational models (User, College, Override, Saved)\n"
        "│   ├── migrations/              # Applied PostgreSQL migrations\n"
        "│   └── seed.ts                  # Database seeding script for admin & student demo\n"
        "├── scripts/\n"
        "│   ├── verify-all.cjs           # Master 10-suite automated pre-deploy verification runner\n"
        "│   ├── run-telegram-bot.mjs     # Standalone Telegram admissions bot runner\n"
        "│   └── generate_report_diagrams.py # Publication diagram rendering script\n"
        "├── src/\n"
        "│   ├── app/                     # Next.js 14 App Router (26 pages, 21 API routes)\n"
        "│   │   ├── (auth)/login/page.tsx\n"
        "│   │   ├── (auth)/signup/page.tsx\n"
        "│   │   ├── admin/page.tsx       # Admin management portal\n"
        "│   │   ├── ai-counsellor/page.tsx # Gemini AI chat interface\n"
        "│   │   ├── api/                 # 21 Serverless API endpoints\n"
        "│   │   ├── careers/             # Career Explorer (211 SSG routes)\n"
        "│   │   ├── colleges/            # 455 Engineering colleges directory\n"
        "│   │   ├── compare/             # 4-way side-by-side comparison matrix\n"
        "│   │   ├── kcet-2026-predictor/ # 50:50 composite score predictor\n"
        "│   │   ├── medical-allied-health/ # 1,638 medical colleges directory\n"
        "│   │   ├── pathways/            # 14 Karnataka state pathways matrix\n"
        "│   │   ├── puc-colleges/        # 6,417 DPUE PU colleges directory\n"
        "│   │   ├── saved/               # Bookmarked colleges & comparisons\n"
        "│   │   └── telegram/            # Telegram bot integration page\n"
        "│   ├── data/                    # High-performance static relational datasets\n"
        "│   │   ├── careers/             # pathways, branches, exams, govtJobs, taxonomy\n"
        "│   │   ├── colleges.json        # 455 real engineering colleges (28 states)\n"
        "│   │   ├── kcet2026Cutoffs.json # 1,218 branch cutoff entries (250 colleges)\n"
        "│   │   ├── pucColleges.json     # 6,417 Karnataka PU colleges\n"
        "│   │   └── karnatakaMedicalSeats.json # 1,638 medical seats (11 disciplines)\n"
        "│   └── lib/                     # Core business logic, db, auth, AI & predictor\n"
        "└── tests/                       # Unit and integration test suites"
    )
    add_code_block(doc, tree_str, "Listing B.1: EduSelect Architecture Directory Map")

    add_heading_1(doc, "Appendix C: Live System Demonstration Flow & Viva Script")
    add_body_paragraph(
        doc,
        "During external viva-voce examination, the platform demonstration should be executed according to the following 5-step sequence:"
    )
    add_bullet_point(
        doc,
        "Step 1: Automated Verification Demonstration: Open the terminal and execute 'node scripts/verify-all.cjs'. Highlight to the examiners that all 10 pre-deploy suites pass (0 errors), verifying 455 colleges, 1,218 cutoffs, 6,417 PU colleges, 1,638 medical seats, zero secret leaks, and successful Next.js static build of 216 pages.",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Step 2: KCET 2026 Predictor Demonstration: Navigate to /kcet-2026-predictor. Demonstrate live slider adjustments (e.g., KCET = 150/180, Board = 285/300). Show the real-time 50:50 composite score (89.17) and point out the resulting High Chance matches (e.g., BMSCE, MSRIT) categorized dynamically by category quota.",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Step 3: Hallucination-Guarded AI Counsellor Demonstration: Navigate to /ai-counsellor. First, submit a non-educational prompt ('Write python code for bubble sort') to demonstrate the scope guardrail refusal. Next, ask 'Can I become a doctor with PCM?' to demonstrate the strict National Medical Commission (NMC) regulatory guardrail.",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Step 4: 4-Way Comparison Matrix & Medical Domain Isolation: Add RVCE, BMSCE, and PES University to the comparison dock. Navigate to /compare to display side-by-side NIRF, fees, and placement packages. Next, navigate to /medical-allied-health to prove that the medical dock is strictly isolated.",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Step 5: Cloud Database & Serverless Architecture Verification: Open /admin to demonstrate the Prisma schema and Neon PostgreSQL connection. Explain how runtime college overrides merge with static data with a 1.5s circuit breaker.",
        bold_prefix="• "
    )
