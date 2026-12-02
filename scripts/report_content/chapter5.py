import os
from docx.shared import Pt
from .helpers import (
    add_chapter_title, add_heading_1, add_heading_2, add_heading_3,
    add_body_paragraph, add_bullet_point, add_styled_table, add_figure
)

FIG_DIR = os.path.abspath("docs/project_report/figures")

def render_chapter_5(doc):
    add_chapter_title(doc, "5", "METHODOLOGY AND ALGORITHMS")

    add_heading_1(doc, "5.1 KEA KCET 2026 Composite-Score Rank Predictor")
    add_body_paragraph(
        doc,
        "In the state of Karnataka, engineering admissions conducted by the Karnataka Examination Authority (KEA) are governed "
        "by a statutory 50:50 composite normalization formula. Unlike commercial estimators that predict ranks based purely on entrance test "
        "scores, EduSelect implements the authentic statutory algorithm mandated by the Karnataka Selection of Candidates for Admission to "
        "Government Seats in Professional Educational Institutions Rules."
    )

    add_heading_2(doc, "5.1.1 50:50 Composite Normalization Mathematical Formulation")
    add_body_paragraph(
        doc,
        "The mathematical formulation computes normalized percentage marks from two distinct examination boards before synthesizing the composite score:"
    )
    add_body_paragraph(
        doc,
        "1. KCET Entrance Component: KCET evaluates candidates across three compulsory subjects: Physics (60 marks), Chemistry (60 marks), "
        "and Mathematics (60 marks), yielding a maximum total of 180 marks:\n"
        "   Total_KCET = min(180, max(0, Physics_KCET + Chemistry_KCET + Maths_KCET))\n"
        "   KCET_Percentage = (Total_KCET / 180.0) * 100.0"
    )
    add_body_paragraph(
        doc,
        "2. Qualifying Board PCM Component: Candidates are evaluated on their Class 12 / 2nd PUC Board theory and practical marks in Physics "
        "(100 marks), Chemistry (100 marks), and Mathematics (100 marks), yielding a maximum total of 300 marks:\n"
        "   Total_Board = min(300, max(0, Physics_Board + Chemistry_Board + Maths_Board))\n"
        "   Board_Percentage = (Total_Board / 300.0) * 100.0"
    )
    add_body_paragraph(
        doc,
        "3. KEA Composite Score Synthesis: The final composite score represents the equal arithmetic average of both components, "
        "rounded to two decimal places:\n"
        "   Composite_Score = round(((KCET_Percentage * 0.50) + (Board_Percentage * 0.50)), 2)\n"
        "   Composite_Score in [0.00, 100.00]"
    )

    add_heading_2(doc, "5.1.2 Rank Bracket Mapping & Linear Interpolation Algorithm")
    add_body_paragraph(
        doc,
        "Once the composite score is determined, the engine maps the score into one of eleven empirical rank brackets established from historical "
        "KEA merit lists. To provide an exact point estimate rather than a broad range, the engine executes linear interpolation within the matched "
        "bracket, as detailed in Table 5.1."
    )

    # Table 5.1: Rank Brackets
    add_heading_3(doc, "Table 5.1: KEA KCET Historical Rank Bracket Interpolation Mapping")
    brk_headers = ["Bracket ID", "Composite Score Range", "Rank Range [Min - Max]", "Median Rank Interpolation Formula"]
    brk_data = [
        ["Band 1", "Score >= 96.00", "1 - 350", "Rank = round(1 + ((100 - Score) / 4) * 349)"],
        ["Band 2", "92.00 <= Score < 96.00", "351 - 1,200", "Rank = round(351 + ((96 - Score) / 4) * 849)"],
        ["Band 3", "88.00 <= Score < 92.00", "1,201 - 2,800", "Rank = round(1201 + ((92 - Score) / 4) * 1599)"],
        ["Band 4", "83.00 <= Score < 88.00", "2,801 - 5,500", "Rank = round(2801 + ((88 - Score) / 5) * 2699)"],
        ["Band 5", "78.00 <= Score < 83.00", "5,501 - 9,800", "Rank = round(5501 + ((83 - Score) / 5) * 4299)"],
        ["Band 6", "72.00 <= Score < 78.00", "9,801 - 17,500", "Rank = round(9801 + ((78 - Score) / 6) * 7699)"],
        ["Band 7", "66.00 <= Score < 72.00", "17,501 - 28,000", "Rank = round(17501 + ((72 - Score) / 6) * 10499)"],
        ["Band 8", "60.00 <= Score < 66.00", "28,001 - 44,000", "Rank = round(28001 + ((66 - Score) / 6) * 15999)"],
        ["Band 9", "54.00 <= Score < 60.00", "44,001 - 65,000", "Rank = round(44001 + ((60 - Score) / 6) * 20999)"],
        ["Band 10", "48.00 <= Score < 54.00", "65,001 - 92,000", "Rank = round(65001 + ((54 - Score) / 6) * 26999)"],
        ["Band 11", "Score < 48.00", "92,001 - 145,000", "Rank = round(92001 + ((48 - max(20, Score)) / 28) * 52999)"]
    ]
    add_styled_table(doc, brk_headers, brk_data, col_widths=[0.9, 1.6, 1.4, 2.5])

    add_heading_2(doc, "5.1.3 Quota Adjustment & Statutory Horizontal Pools")
    add_body_paragraph(
        doc,
        "In statutory KEA counseling, merit ranks are strictly sequential and immutable; a candidate's merit integer is never artificially altered. "
        "Instead, candidates belonging to reserved categories (Category-1, 2A, 2B, 3A, 3B, SC, ST) and statutory horizontal reservation pools "
        "(15% Rural reservation for candidates completing 10 full academic years in rural Karnataka; 5% Kannada Medium reservation) access dedicated "
        "sub-pools. In historical counseling rounds, this corresponds to an effective cutoff expansion, modeled in Table 5.2."
    )

    # Table 5.2: Quotas
    add_heading_3(doc, "Table 5.2: Quota Adjustments and Effective Cutoff Multipliers")
    q_headers = ["Quota / Category", "Type of Reservation", "Statutory Seat Share", "Algorithm Modeling Rule in EduSelect"]
    q_data = [
        ["General Merit (GM)", "Vertical Open Pool", "50% (Open to all)", "Baseline closing cutoff rank (EffectiveCutoff = RawCutoff)"],
        ["Categories (1, 2A, 2B, 3A, 3B, SC, ST)", "Vertical Social Reservation", "Statutory Percentages", "Direct lookup in college.cutoffs[CategoryKey]; Category-1 falls back to 2A if unlisted"],
        ["Rural Quota", "Horizontal Statutory Pool", "15% across all categories", "EffectiveCutoff = round(RawCutoff * 1.08) (8% threshold leniency)"],
        ["Kannada Medium Quota", "Horizontal Statutory Pool", "5% across all categories", "EffectiveCutoff = round(RawCutoff * 1.08) (8% threshold leniency)"]
    ]
    add_styled_table(doc, q_headers, q_data, col_widths=[1.5, 1.5, 1.2, 2.2])

    add_heading_2(doc, "5.1.4 Chance Zone Categorization Metric")
    add_body_paragraph(
        doc,
        "To translate raw cutoff numbers into actionable option-entry strategies, EduSelect evaluates the ratio between the candidate's predicted "
        "median rank and the effective cutoff rank across all 1,218 branch cutoff records:"
    )
    add_bullet_point(
        doc,
        "High Chance (Green): PredictedRankMedian <= EffectiveCutoff * 0.85. The candidate's estimated rank is comfortably within the historical closing rank. Admission is highly probable in Round 1.",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Moderate Chance (Amber): EffectiveCutoff * 0.85 < PredictedRankMedian <= EffectiveCutoff * 1.12. Competitive match. Admission is probable in Round 2 or the Extended Casual Vacancy Round.",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Dream / Ambitious (Purple): EffectiveCutoff * 1.12 < PredictedRankMedian <= EffectiveCutoff * 1.35. Ambitious aspirational choice. Strategically recommended for top-tier preference ordering in Round 1 option entry.",
        bold_prefix="• "
    )

    # Embed Figure 5.1
    fig_5_1_path = os.path.join(FIG_DIR, "Figure_5_1_KCET_Prediction_Flowchart.png")
    add_figure(doc, fig_5_1_path, "Figure 5.1: KCET 2026 50:50 Composite Normalization and Bracket Allotment Flowchart", width_inches=5.8)

    add_heading_1(doc, "5.2 Hallucination-Guarded AI Career & College Counsellor")
    add_body_paragraph(
        doc,
        "The AI counseling architecture in EduSelect is designed to solve the critical hallucination vulnerability inherent in generic generative models. "
        "The end-to-end pipeline is illustrated in Figure 5.2."
    )

    # Embed Figure 5.2
    fig_5_2_path = os.path.join(FIG_DIR, "Figure_5_2_AI_Counsellor_Pipeline.png")
    add_figure(doc, fig_5_2_path, "Figure 5.2: Hallucination-Guarded AI Counsellor Ingestion and Whitelist Validation Pipeline", width_inches=6.0)

    add_heading_2(doc, "5.2.1 Scope Restriction & Non-Educational Guardrail")
    add_body_paragraph(
        doc,
        "To ensure that computing resources and conversational tokens are dedicated strictly to higher education guidance, incoming messages are passed "
        "through the isNonEducationalQuery() regex filter in src/app/api/ai/chat/route.ts. The filter detects coding/debugging requests "
        "('write python code', 'debug my function', 'SELECT * FROM') and unrelated trivia ('recipe', 'who won the match', 'celebrity gossip'). "
        "Non-educational queries immediately short-circuit, returning a standardized SCOPE_RESTRICTION_REPLY without consuming Gemini API tokens."
    )

    add_heading_2(doc, "5.2.2 Candidate-Catalogue Ingestion Pipeline")
    add_body_paragraph(
        doc,
        "When an educational query is validated, the retrieveRelevantData() engine performs multi-dataset information retrieval across the in-memory "
        "static repositories. It extracts matching pathways from pathways.json, engineering branches from engineeringBranches.json, entrance exams from "
        "exams.json, and top matching colleges from colleges.json (e.g., RVCE, BMSCE, MSRIT, PES, UVCE). This compact, verified context is formatted and "
        "injected directly into the system instruction prompt of Google Gemini."
    )

    add_heading_2(doc, "5.2.3 Statutory NMC Compliance Rules")
    add_body_paragraph(
        doc,
        "The system prompt strictly grounds generative responses in authentic Indian educational regulations. Specifically, it enforces the "
        "National Medical Commission (NMC) mandate: under Indian law, eligibility for NEET-UG and MBBS admissions strictly requires Biology or Biotechnology "
        "in Class 11-12. If a student with pure Mathematics (PCM) asks how to become a doctor, the system is explicitly prohibited from recommending PCM, "
        "and must mandate Science - PCB (a-pcb) or PCMB (a-pcmb) as the necessary prerequisite."
    )

    add_heading_2(doc, "5.2.4 Whitelist ID Verification Filter Algorithm")
    add_body_paragraph(
        doc,
        "In the structured career recommendation endpoint (src/app/api/careers/ai/route.ts), post-generation verification is enforced. "
        "The server constructs an allowed ID set: allowedIds = new Set(compactCatalogue.map(c => c.itemId)). When Gemini returns structured JSON, "
        "every recommended item is cross-checked against allowedIds. If the model outputs hallucinated IDs or if fewer than 2 valid items pass verification, "
        "the response is rejected, and the system automatically invokes the deterministic rule-based fallback engine."
    )

    add_heading_2(doc, "5.2.5 Deterministic Rule-Based Fallback Architecture")
    add_body_paragraph(
        doc,
        "To guarantee 100% operational reliability even when the Gemini API key is unconfigured (as in local testing), rate-limited, or timing out (>20s), "
        "the platform incorporates an extensive deterministic rule-based fallback engine (buildRuleBasedReply). This engine contains 12 deeply researched "
        "expert counseling decision trees:"
    )
    add_bullet_point(doc, "NMC Doctor / MBBS Pathway Tree: Enforces PCB/PCMB prerequisites, NEET-UG single entrance exam, and 5.5-year duration.", bold_prefix="1. ")
    add_bullet_point(doc, "Class 10 Transition Tree: Details Senior Secondary Streams (Science, Commerce, Arts), 3-year Polytechnic Diplomas, and ITI trades.", bold_prefix="2. ")
    add_bullet_point(doc, "Medical Service Bonds & Global Licensure: Details compulsory 1-5 year state rural service bonds and WFME 10-year accreditation unlocking USMLE / PLAB.", bold_prefix="3. ")
    add_bullet_point(doc, "Chartered Accountancy (ICAI New Scheme): Details the revised 24-month articleship, Self-Paced Online Modules (SPOM), and corporate salary tiers.", bold_prefix="4. ")
    add_bullet_point(doc, "Washington Accord & NBA Tier-1 Accreditation: Explains international engineering degree equivalence and US FE/PE licensing.", bold_prefix="5. ")
    add_bullet_point(doc, "Premier Karnataka Engineering Comparison: Comprehensive comparison table of NITK Surathkal, RVCE, PES, BMSCE, MSRIT, and UVCE with KEA codes, NIRF ranks, median CTC, and GM cutoffs.", bold_prefix="6. ")
    add_bullet_point(doc, "Merchant Navy Pathways: Contrasts B.Sc Nautical Science (IMU-CET) vs. B.Tech Marine Engineering and tax-free ocean salaries.", bold_prefix="7. ")
    add_bullet_point(doc, "Engineering Branch Comparison: Detailed side-by-side analysis of CSE vs. ECE vs. AI/DS curriculum, starting packages, and PSU GATE demand.", bold_prefix="8. ")
    add_bullet_point(doc, "Polytechnic Diploma vs. 11th Science: Explains KEA DCET lateral entry directly into 2nd-year B.Tech, saving one foundation year.", bold_prefix="9. ")
    add_bullet_point(doc, "Central Government Jobs After 10th & 12th: Details NDA officer entry, SSC CHSL, Railway RRB NTPC, and Agniveer recruitments.", bold_prefix="10. ")
    add_bullet_point(doc, "ITI Craftsman Trades: Details Electrician, Fitter, COPA certifications, and lateral entry into 2nd-year polytechnic.", bold_prefix="11. ")
    add_bullet_point(doc, "Catalogue-Matched Guidance: Dynamic synthesis of matched pathways, branches, exams, and verified colleges from the local repository.", bold_prefix="12. ")

    add_heading_1(doc, "5.3 Multi-Entity Search, Filter, Sort and Relational Linking Engine")
    add_body_paragraph(
        doc,
        "The search subsystem (src/lib/search/fuzzy.ts and src/app/api/search/route.ts) implements multi-field tokenized matching. "
        "When a user types a query (e.g., 'rv college computer science' or 'mbbs bangalore'), the search token is normalized, stripped of stop words, "
        "and matched across entity attributes: college names, city, state, branch names, and entrance exam acronyms. Records are scored based on exact name match, "
        "prefix match, and acronym match, returning categorized results spanning Engineering Colleges, PUC Colleges, Medical Seats, and Career Pathways."
    )

    add_heading_1(doc, "5.4 Security, Rate Limiting and Access Control Architecture")
    add_body_paragraph(
        doc,
        "System security is enforced through three orthogonal mechanisms: (1) Sliding-Window Rate Limiting (src/lib/rateLimit.ts) tracks IP timestamps "
        "in an in-memory Map, pruning expired timestamps outside a 60-second window to prevent Denial of Service and API quota exhaustion; "
        "(2) NextAuth.js JWT session handling signs encrypted cookies, while user passwords are encrypted using salted bcrypt hashes (10 rounds); "
        "and (3) Role-Based Access Control (RBAC) verifies the user's role claim (USER vs. ADMIN) in protected API routes (/api/admin/*), preventing unauthorized "
        "manipulation of college overrides."
    )

    doc.add_page_break()
