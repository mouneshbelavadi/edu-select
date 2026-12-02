from docx.shared import Pt
from .helpers import (
    add_chapter_title, add_heading_1, add_heading_2,
    add_body_paragraph, add_bullet_point, add_styled_table
)

def render_chapter_2(doc):
    add_chapter_title(doc, "2", "LITERATURE SURVEY")

    add_heading_1(doc, "2.1 Overview of Existing College Discovery Platforms")
    add_body_paragraph(
        doc,
        "In the contemporary Indian educational technology ecosystem, commercial web aggregators—most notably Shiksha (Info Edge), "
        "CollegeDunia, Careers360, and GetMyUni—dominate organic search traffic for higher education queries. A critical examination of their "
        "architectural and business models reveals that these platforms operate primarily as commercial lead-generation classifieds rather than "
        "objective counseling engines. Their primary revenue model is Cost-Per-Lead (CPL) and Cost-Per-Acquisition (CPA), where private colleges "
        "pay fees ranging from ₹150 to ₹1,500 per verified student lead (consisting of name, contact number, email, and prospective entrance score)."
    )
    add_body_paragraph(
        doc,
        "To maximize lead volume, commercial aggregators enforce aggressive data-capture walls. Students are frequently prevented from viewing "
        "basic institutional parameters—such as tuition fees, previous-year closing cutoffs, or campus placement statistics—without submitting their "
        "mobile numbers for SMS One-Time Password (OTP) verification. Once collected, student contact information is broadcast across call centers "
        "of sponsored private universities, subjecting candidates and their parents to persistent telemarketing. Furthermore, search results and "
        "'Top College' rankings are distorted: institutions paying premium sponsorship tiers are surfaced at the top of query results labeled as "
        "'Featured' or 'Sponsored', while official National Institutional Ranking Framework (NIRF) rankings published by the Ministry of Education "
        "are subordinated or omitted entirely. Subjective user review scores are routinely inflated to 4.5/5.0 stars, obscuring infrastructural and academic deficits."
    )

    add_heading_1(doc, "2.2 Government Counseling Portals and Information Latency")
    add_body_paragraph(
        doc,
        "Statutory admissions and counseling bodies in India operate centralized counseling web portals. At the national level, the Joint Seat "
        "Allocation Authority (JoSAA) and Central Seat Allocation Board (CSAB) manage admissions for IITs, NITs, and IIITs, while the Medical "
        "Counseling Committee (MCC) and Directorate General of Health Services (DGHS) oversee all-India quota medical seats. In Karnataka, the "
        "Karnataka Examination Authority (KEA) conducts state-level counseling for undergraduate engineering (UGCET), medical/dental (NEET state quota), "
        "and polytechnic lateral entry (DCET)."
    )
    add_body_paragraph(
        doc,
        "While statutory portals provide uncorrupted authoritative data, their user experience and technological architecture present severe operational barriers:"
    )
    add_bullet_point(
        doc,
        "Static PDF Proliferation: Seat matrices and closing rank cutoffs are published as massive, unindexed PDF documents often exceeding 300 to 500 pages per counseling round. Parents and students are forced to manually scan thousands of rows to cross-reference college codes and branch cutoffs.",
        bold_prefix="1. "
    )
    add_bullet_point(
        doc,
        "Lack of Cross-Institutional Comparison: Statutory portals do not provide side-by-side analytical tools. A candidate cannot contrast the placement records, tuition fee differentials, or NIRF parameters of two competing institutions (e.g., RVCE Bengaluru vs. BMSCE Bengaluru) within the counseling portal.",
        bold_prefix="2. "
    )
    add_bullet_point(
        doc,
        "Absence of Longitudinal Career Guidance: Government counseling systems are strictly transactional—they allocate seats based on rank but provide zero visibility into what a specific engineering branch entails, what entrance exams apply for higher studies (e.g., GATE, CAT), or what industry salary tiers await graduates.",
        bold_prefix="3. "
    )

    add_heading_1(doc, "2.3 National Institutional Ranking Framework (NIRF) Methodology")
    add_body_paragraph(
        doc,
        "To establish an objective, auditable standard of institutional excellence, the Ministry of Human Resource Development (now Ministry of Education), "
        "Government of India, launched the National Institutional Ranking Framework (NIRF) in September 2015. NIRF evaluates institutions across five "
        "core parameters, assigning defined percentage weightages to each cluster:"
    )
    add_bullet_point(
        doc,
        "Teaching, Learning & Resources (TLR) - Weightage: 0.30: Evaluates core faculty student ratios (FSR), faculty qualification doctoral ratios (FQ), financial resource utilization on academic infrastructure (FRU), and student strength including doctoral scholars (SS).",
        bold_prefix="• Parameter 1: "
    )
    add_bullet_point(
        doc,
        "Research and Professional Practice (RPC) - Weightage: 0.30: Measures peer-reviewed publication count indexed in Scopus and Web of Science (PU), citation quality and impact (CI), patented inventions published and granted (IPR), and funded research project earnings (FPPP).",
        bold_prefix="• Parameter 2: "
    )
    add_bullet_point(
        doc,
        "Graduation Outcomes (GO) - Weightage: 0.20: Evaluates the percentage of graduating students placed through campus recruitment and median placement CTC (GPH), student progression to top higher educational institutes (GHE), and university examination pass percentages (GUE).",
        bold_prefix="• Parameter 3: "
    )
    add_bullet_point(
        doc,
        "Outreach and Inclusivity (OI) - Weightage: 0.10: Measures percentage of students from other states and countries (RD), women student and faculty diversity (WD), economically and socially disadvantaged students (ESCS), and facilities for physically challenged students (PCS).",
        bold_prefix="• Parameter 4: "
    )
    add_bullet_point(
        doc,
        "Perception (PR) - Weightage: 0.10: Assesses institutional reputation through peer perception surveys conducted among employers, academic peers, and industry professionals.",
        bold_prefix="• Parameter 5: "
    )
    add_body_paragraph(
        doc,
        "EduSelect directly adopts the official NIRF 2025 engineering rankings as its default sorting metric for national colleges. "
        "Crucially, the platform enforces strict data transparency: colleges unranked within NIRF 2025 are cleanly designated as 'Unranked' rather than "
        "assigned fabricated star ratings, and unrated institutes have their rating fields stored as null, avoiding misleading numerical averages."
    )

    add_heading_1(doc, "2.4 Generative LLMs and Hallucination in Educational Counseling")
    add_body_paragraph(
        doc,
        "The proliferation of frontier Large Language Models—such as OpenAI GPT-4, Anthropic Claude, and Google Gemini—has created new avenues for automated "
        "conversational guidance. However, in the high-stakes domain of educational counseling, generic LLMs present acute risks due to the well-documented "
        "phenomenon of model hallucination. As surveyed by Ji et al. (ACM Computing Surveys, 2023), hallucinations in natural language generation are classified "
        "into intrinsic hallucinations (synthesizing content that directly contradicts source evidence) and extrinsic hallucinations (generating ungrounded assertions "
        "that cannot be verified from source data)."
    )
    add_body_paragraph(
        doc,
        "In educational counseling benchmarks, generic LLMs exhibit severe failure modes when queried about Indian higher education:"
    )
    add_bullet_point(
        doc,
        "Fabrication of Cutoffs and Seat Counts: When asked for closing ranks of state CETs (e.g., KCET cutoff for Computer Science at MSRIT), ungrounded LLMs hallucinate plausible-sounding but fictitious integers (e.g., inventing 'cutoff rank 4,210' for an actual closing rank of 1,840).",
        bold_prefix="1. "
    )
    add_bullet_point(
        doc,
        "Violation of Statutory Medical Regulations: Under the National Medical Commission (NMC) Regulations, 2023, eligibility for NEET-UG and MBBS admissions strictly mandates that candidates must have completed Class 11-12 with Physics, Chemistry, and Biology/Biotechnology. Generic LLMs frequently advise students that a pure Mathematics stream (PCM) is sufficient for medical entrance, providing legally catastrophic advice.",
        bold_prefix="2. "
    )
    add_bullet_point(
        doc,
        "Confusion of State Quotas and Lateral Entry: Uncalibrated models frequently fail to distinguish between DCET 2nd-year lateral entry eligibility for polytechnic diploma holders versus standard 1st-year admissions via KCET.",
        bold_prefix="3. "
    )
    add_body_paragraph(
        doc,
        "EduSelect addresses this challenge through a multi-tiered defense: Candidate-Catalogue Injection, Strict Whitelist Filtering, Statutory Guardrail "
        "System Prompts, and an automatic fallback to 12 curated deterministic counseling trees whenever the API is unavailable or outputs non-whitelisted items."
    )

    add_heading_1(doc, "2.5 Psychometric Frameworks & Career Trajectory Models")
    add_body_paragraph(
        doc,
        "To provide structured career recommendations rather than arbitrary suggestions, EduSelect synthesizes established psychometric science with "
        "the curricular guidelines of the National Education Policy (NEP 2020). The platform integrates the RIASEC Vocational Typology developed by "
        "psychologist John L. Holland. Holland's model posits that vocational choice represents an expression of personality across six personality orientations:"
    )
    add_bullet_point(
        doc,
        "Realistic (R): Preference for concrete, physical manipulation of tools, machines, and hardware systems (mapped to Mechanical, Civil, Electrical Engineering, and ITI Craftsman Trades).",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Investigative (I): Preference for analytical, mathematical, and scientific inquiry (mapped to Computer Science, AI & Data Science, Pure Physics, and Medical Research).",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Artistic (A): Preference for unstructured, expressive, and innovative design (mapped to Architecture, UI/UX Design, and Media Communications).",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Social (S): Preference for interpersonal assistance, pedagogy, and healthcare (mapped to Clinical Medicine, Nursing, Physiotherapy, and Educational Services).",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Enterprising (E): Preference for organizational leadership, persuasion, and financial strategy (mapped to Corporate Management, Chartered Accountancy, and Tech Entrepreneurship).",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Conventional (C): Preference for structured data management, computational accounting, and regulatory compliance (mapped to Corporate Law, Public Administration, and Banking).",
        bold_prefix="• "
    )
    add_body_paragraph(
        doc,
        "Furthermore, EduSelect operationalizes the National Credit Framework (NCrF) under NEP 2020 by structuring educational pathways across sequential "
        "qualification tiers: Class 10 (Secondary), Class 12 / PUC (Higher Secondary), 3-Year Polytechnic Diplomas, Undergraduate Engineering (B.Tech / B.E.), "
        "and Postgraduate Research, ensuring seamless lateral progression."
    )

    add_heading_1(doc, "2.6 Comparative Analysis of Existing Systems vs EduSelect")
    add_body_paragraph(
        doc,
        "To explicitly demonstrate the architectural and ethical superiority of EduSelect, Table 2.1 provides a detailed comparative matrix evaluating "
        "commercial aggregators, government portals, generic conversational LLMs, and EduSelect across 12 critical technical and functional dimensions."
    )

    # Table 2.1: Comparison Table
    add_heading_2(doc, "Table 2.1: Comprehensive Feature Comparison: Commercial Platforms vs EduSelect")
    comp_headers = ["Evaluation Dimension", "Commercial Aggregators (Shiksha / CollegeDunia)", "Govt Portals (KEA / JoSAA / MCC)", "Generic LLMs (ChatGPT / Claude)", "EduSelect (This Work)"]
    comp_data = [
        ["Data Monetization & Privacy", "Aggressive lead harvesting; sells student phone/email to private colleges as sales leads", "Zero monetization; strict government confidentiality", "User prompt data logged for model training (unless opted out)", "100% Free & Open-Access; zero phone capture; zero third-party ads"],
        ["Default Ranking Basis", "Sponsored / Paid Featured placement; synthetic 4.5/5 user star ratings", "Official merit cutoff rank order", "Subjective web scraped opinions; frequent bias", "Official NIRF 2025 Engineering Rankings; unranked colleges cleanly labeled"],
        ["Pan-India Colleges Coverage", "Vast listings but heavily skewed toward paying private advertisers", "Restricted strictly to respective counseling boundary", "General unverified knowledge base", "455 Real Engineering Colleges across all 28 Indian States (100% pan-India)"],
        ["Karnataka State Repository", "Scattered, superficial listings without approved seat breakdowns", "Authoritative but distributed across 400+ page static PDFs", "Superficial knowledge; frequently mixes board rules", "6,417 DPUE PU Colleges (32 dist.) & 1,638 Medical/Allied Seats (11 disciplines)"],
        ["KCET 2026 Rank Prediction", "Crude rank calculators based solely on entrance score", "None; provides raw historical cutoff tables only", "Cannot calculate composite scores accurately", "Deterministic 50:50 composite score calculator across 1,218 cutoffs & 7 quotas"],
        ["AI Guidance Architecture", "Rule-based marketing chatbots pushing sponsored admissions", "None", "Unguarded generative text; high hallucination risk", "Candidate-catalogue injection with strict whitelist filter & 12 rule-based fallbacks"],
        ["Statutory Guardrails", "None; promotes paid admissions regardless of student eligibility", "Rigid regulatory compliance; zero exploratory guidance", "Frequently hallucinates non-compliant advice (e.g. PCM for MBBS)", "Strictly enforces NMC medical rules & KEA statutory composite weighting"],
        ["Multi-College Comparison", "Basic side-by-side view with sponsored colleges prioritized", "None; user must manually cross-reference PDF sheets", "Textual comparison without standardized metrics", "Up to 4-way side-by-side engineering compare dock; isolated medical comparison"],
        ["Career Explorer Taxonomy", "Siloed course listing pages with commercial enrollment links", "None", "General career descriptions without salary bands", "108 pathways, 98 exams, 31 branches, 44 govt jobs; 211 SSG dynamic routes"],
        ["Messaging Bot Integration", "WhatsApp spam bots pushing sales leads", "None", "Telegram / Discord bots without verified datasets", "Dedicated Telegram Bot (@EDUSELECTADVISOR_BOT) supporting /cutoff, /roadmap"],
        ["Secret Leaks & Client Safety", "Heavy client-side trackers and analytics scripts", "Legacy government server stacks", "Client-side API key leakage common in student apps", "Zero-secret leak scanner verified; strict server-side isolation via server-only"],
        ["Deployment Architecture", "Monolithic cloud instances with high hosting overhead", "Centralized on-premise government data centers", "Cloud API endpoints", "Serverless-native on Netlify with Neon Serverless PostgreSQL & edge caching"]
    ]
    add_styled_table(doc, comp_headers, comp_data, col_widths=[1.2, 1.4, 1.3, 1.3, 1.4])

    add_heading_1(doc, "2.7 Identified Research and Engineering Gap")
    add_body_paragraph(
        doc,
        "Synthesizing the findings from the literature survey highlights three fundamental research and engineering gaps in the current state of the art:"
    )
    add_bullet_point(
        doc,
        "The Ethical Gap: No existing platform provides verified pan-India and state-specific higher education guidance without monetizing student data or distorting institutional rankings in favor of commercial sponsors.",
        bold_prefix="1. "
    )
    add_bullet_point(
        doc,
        "The Algorithmic Gap: Existing rank estimators treat state-level counseling simplistically, ignoring statutory composite score normalization formulas (such as KEA's 50:50 weighting between board exams and CET marks) and reservation seat adjustments (such as Rural 15% and Kannada Medium 5% horizontal pools).",
        bold_prefix="2. "
    )
    add_bullet_point(
        doc,
        "The Reliability Gap in Generative Guidance: While generative LLMs excel at conversational interaction, there has been no production implementation tailored for Indian admissions that successfully eliminates hallucinations by constraining recommendations strictly to an in-memory verified candidate catalogue with statutory guardrails.",
        bold_prefix="3. "
    )
    add_body_paragraph(
        doc,
        "EduSelect was designed and engineered specifically to bridge these three critical gaps."
    )

    doc.add_page_break()
