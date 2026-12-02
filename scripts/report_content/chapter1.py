from docx.shared import Pt
from .helpers import (
    add_chapter_title, add_heading_1, add_heading_2,
    add_body_paragraph, add_bullet_point, add_styled_table
)

def render_chapter_1(doc):
    add_chapter_title(doc, "1", "INTRODUCTION")

    add_heading_1(doc, "1.1 Background & Context of Indian Higher Education")
    add_body_paragraph(
        doc,
        "Higher education in India represents one of the largest and most complex educational ecosystems in the world. "
        "With over 1,100 universities, 45,000 affiliated colleges, and an annual student enrollment exceeding 4.3 crore (43 million) "
        "across general, technical, and professional streams, the post-secondary transition represents a monumental socioeconomic juncture. "
        "Every academic year, approximately 2.5 crore students complete secondary (Class 10 / SSLC) and senior secondary (Class 12 / PUC) "
        "examinations across central boards (CBSE, CISCE) and state boards. For these aspirants, the selection of an undergraduate discipline "
        "and institution directly determines their long-term employment trajectory, economic mobility, and geographic settlement."
    )
    add_body_paragraph(
        doc,
        "Historically, educational decision-making in India has operated under intense societal pressure and extreme information scarcity. "
        "Students and their parents routinely navigate admissions without objective guidance, relying heavily on informal peer recommendations, "
        "coaching institute advertisements, and subjective familial perceptions. In states with dense technical education hubs such as Karnataka—which "
        "hosts over 250 engineering colleges, 6,400 Pre-University colleges, and premier medical institutes—the sheer volume of seat matrices, "
        "category quotas (General Merit, Category-1, 2A, 2B, 3A, 3B, SC, ST, Rural, and Kannada Medium), and differential fee structures makes "
        "unassisted decision-making extraordinarily difficult."
    )

    add_heading_1(doc, "1.2 Motivation")
    add_body_paragraph(
        doc,
        "The motivation behind engineering EduSelect stems from the acute commercialization and distortion that currently plagues the higher education "
        "discovery space in India. In recent years, commercial web portals (e.g., Shiksha, CollegeDunia, Careers360) have transformed college discovery "
        "into a predatory lead-generation business. On these commercial sites, students are subjected to aggressive data harvesting: phone numbers and email "
        "addresses are captured behind mandatory registration walls and sold to private institutions as commercial sales leads. Consequently, private colleges "
        "that pay high marketing sponsorships are promoted as 'Top Ranked', artificially inflated with synthetic reviews, while official statutory benchmarks—such "
        "as National Institutional Ranking Framework (NIRF) scores and state cutoff data—are obscured."
    )
    add_body_paragraph(
        doc,
        "Furthermore, professional private career counselors charge anywhere from ₹2,000 to ₹10,000 per consultation session, placing individualized "
        "career guidance entirely out of reach for over 90% of Indian families, particularly those from rural, semi-urban, or economically disadvantaged backgrounds. "
        "The advent of general-purpose Large Language Models (LLMs) such as OpenAI ChatGPT and Google Gemini has demonstrated immense conversational potential, "
        "yet these models suffer from the critical flaw of hallucination: they frequently invent nonexistent admission cutoffs, confuse statutory board rules, "
        "and provide legally invalid advice. There is an urgent, undeniable need for an open-access, non-commercial, statutory-compliant web ecosystem that provides "
        "verified college data, deterministic rank prediction, and hallucination-guarded AI counseling at zero cost to the end user."
    )

    add_heading_1(doc, "1.3 Problem Statement")
    add_body_paragraph(
        doc,
        "Indian secondary and senior secondary students face a severe systemic disconnect between institutional selection (where to study) and career "
        "trajectory navigation (what that degree leads to in the industry). This overarching problem manifests across five specific dimensions:"
    )
    add_bullet_point(
        doc,
        "Commercial Listing Bias: Existing web aggregators monetize student anxiety by prioritizing sponsored institutions over verified academic merit, hiding official NIRF rankings and verified fee structures.",
        bold_prefix="1. "
    )
    add_bullet_point(
        doc,
        "Information Asymmetry in KEA Counseling: In Karnataka, the Karnataka Examination Authority (KEA) computes an engineering merit rank using a complex 50:50 composite score between KCET entrance marks and Class 12 Board PCM marks across multiple reservation categories. Students lack deterministic tools to forecast realistic admission cutoffs.",
        bold_prefix="2. "
    )
    add_bullet_point(
        doc,
        "Siloed Institutional Directories: Secondary school students exploring 11th/PUC combinations, medical aspirants seeking allied health seats, and engineering aspirants evaluating college branches must navigate fragmented, multi-hundred-page government PDF notifications without centralized search or comparison capabilities.",
        bold_prefix="3. "
    )
    add_bullet_point(
        doc,
        "Statutory Non-Compliance and Misguidance: Uninformed students frequently make legally invalid subject choices—such as opting for pure Science PCM expecting to qualify for MBBS admissions, unaware that National Medical Commission (NMC) regulations strictly mandate Biology in Class 11-12 for NEET-UG eligibility.",
        bold_prefix="4. "
    )
    add_bullet_point(
        doc,
        "Unreliable LLM Hallucinations: Generic AI conversational chatbots invent fabricated fee ranges, hallucinate college cutoffs, and fail to ground advice in official Indian curricular pathways.",
        bold_prefix="5. "
    )

    add_heading_1(doc, "1.4 Objectives of the Project")
    add_body_paragraph(
        doc,
        "To decisively resolve the aforementioned challenges, the EduSelect project was conceived and executed with the following primary engineering objectives:"
    )
    add_bullet_point(
        doc,
        "To compile, clean, and verify an authoritative pan-India dataset of 455 real engineering colleges across all 28 Indian States, integrating official NIRF 2025 rankings, verified tuition fee bands, and branch offerings.",
        bold_prefix="• Objective 1: "
    )
    add_bullet_point(
        doc,
        "To engineer an exhaustive Karnataka state educational repository comprising 6,417 DPUE Pre-University colleges across 32 educational districts and 1,638 medical and allied health science colleges across 11 health disciplines.",
        bold_prefix="• Objective 2: "
    )
    add_bullet_point(
        doc,
        "To develop a deterministic KEA UGCET 2026 cutoff prediction engine implementing the statutory 50:50 composite score normalization formula and linear interpolation across 1,218 historical cutoff records and 7 reservation categories.",
        bold_prefix="• Objective 3: "
    )
    add_bullet_point(
        doc,
        "To architect an exhaustive relational Career Explorer mapping 108 educational pathways, 98 entrance examinations, 31 engineering branches, 28 graduate careers, and 44 government jobs, pre-rendered across 211 static routes via Static Site Generation (SSG).",
        bold_prefix="• Objective 4: "
    )
    add_bullet_point(
        doc,
        "To design and deploy a hallucination-guarded AI Career Counsellor utilizing candidate-catalogue injection, strict whitelist validation, NMC regulatory guardrails, and a 12-branch deterministic rule fallback engine.",
        bold_prefix="• Objective 5: "
    )
    add_bullet_point(
        doc,
        "To implement an isolated multi-college comparison matrix enabling up to 4-way side-by-side evaluation of engineering metrics while preventing cross-domain mixing with medical health science seats.",
        bold_prefix="• Objective 6: "
    )
    add_bullet_point(
        doc,
        "To deliver a 24/7 accessible Telegram messaging bot providing instantaneous rank predictions, career roadmaps, and college searches for mobile and low-bandwidth users.",
        bold_prefix="• Objective 7: "
    )
    add_bullet_point(
        doc,
        "To validate the entire system through an automated 10-suite verification runner guaranteeing 100% schema integrity, zero secret leaks, and robust serverless deployment on Netlify with Neon PostgreSQL.",
        bold_prefix="• Objective 8: "
    )

    add_heading_1(doc, "1.5 Scope of the Platform")
    add_body_paragraph(
        doc,
        "The functional scope of EduSelect encompasses both national-level higher education discovery and intensive state-level (Karnataka) admissions counseling. "
        "At the national level, the platform covers technical engineering institutions across all 28 Indian states, incorporating central institutes "
        "(IITs, NITs, IIITs), deemed universities, and state-affiliated colleges. At the Karnataka state level, the scope extends across all key educational tiers: "
        "secondary to senior secondary (DPUE PU colleges), technical diploma pathways (DTE Polytechnic lateral entry via DCET), undergraduate engineering (KEA KCET cutoffs), "
        "and health sciences (NEET-UG medical, dental, pharmacy, and nursing seat matrices)."
    )

    # Table 1.1: Target User Groups
    add_heading_2(doc, "Table 1.1: Target User Groups and Feature Utilization Matrix")
    u_headers = ["User Group", "Educational Level", "Primary Information Need", "Platform Feature Utilized"]
    u_data = [
        ["Class 10 Aspirants", "Secondary School (SSLC / 10th)", "Selection of 11th/PUC combinations (PCMB, PCMC, EBAC, Arts) vs. Polytechnic Diplomas vs. ITI trades.", "Career Explorer (/careers), DPUE Directory (/puc-colleges), Pathways Matrix (/pathways)"],
        ["PUC Science (PCM)", "Senior Secondary (+2 / 12th)", "Predicting KCET engineering ranks, discovering top VTU/autonomous colleges, comparing placement records.", "KCET 2026 Predictor (/kcet-2026-predictor), Colleges Directory (/colleges), 4-Way Compare (/compare)"],
        ["PUC Science (PCB)", "Senior Secondary (+2 / 12th)", "Finding medical, dental, pharmacy, and nursing colleges with approved KEA seat quotas.", "Medical & Allied Health Directory (/medical-allied-health), Dedicated Medical Compare Dock"],
        ["Diploma Holders", "Polytechnic / Vocational", "Identifying DCET lateral entry seats directly into 2nd-year B.Tech, evaluating 3-tier salary progressions.", "Technical Pathways (/pathways), DTE Polytechnic Diplomas, PMB Paramedical Matrices"],
        ["Parents & Guardians", "Decision Influencers", "Verifying transparent fee structures, distinguishing Government Quota fees from Private Quota tuition.", "Transparent 'Est.' fee badges, Official NIRF 2025 ranks, KEA seat ratio breakdowns"],
        ["Low-Bandwidth Users", "Mobile / Rural Aspirants", "Instant admissions guidance without high-end laptops or broadband internet connectivity.", "24/7 Dedicated Telegram Admissions Chatbot (@EDUSELECTADVISOR_BOT)"],
        ["System Administrators", "Academic Governance", "Overriding college metadata, managing student roles, monitoring verification test suites.", "Admin CMS Dashboard (/admin), Automated 10-Suite Runner (scripts/verify-all.cjs)"]
    ]
    add_styled_table(doc, u_headers, u_data, col_widths=[1.1, 1.2, 2.0, 1.9])

    add_heading_1(doc, "1.6 Organization of the Report")
    add_body_paragraph(
        doc,
        "The remainder of this project report is organized as follows:"
    )
    add_bullet_point(
        doc,
        "Chapter 2: Literature Survey reviews existing commercial college aggregators, government counseling portals, the official NIRF ranking methodology, LLM hallucination research, and psychometric models. It presents a comprehensive 12-dimension comparative analysis and defines the identified engineering gap.",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Chapter 3: System Requirements and Analysis details the functional requirements (FR1-FR12), non-functional requirements (NFR1-NFR8), hardware and software specifications, and the feasibility study across technical, economic, operational, and legal dimensions.",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Chapter 4: System Design presents the high-level three-tier architecture, Level 0 and Level 1 Data Flow Diagrams, Entity-Relationship modeling derived from Prisma schema, UML use case modeling, and page flow state transitions.",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Chapter 5: Methodology and Algorithms provides mathematical formulations and algorithms for the KEA 50:50 composite score predictor, the hallucination-guarded candidate-catalogue injection pipeline, fuzzy search scoring, and sliding-window rate limiting.",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Chapter 6: Implementation describes the complete technology stack, module-wise implementation, key 10-15 line code listings with technical explanations, Neon PostgreSQL database configuration, and Netlify serverless deployment.",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Chapter 7: Testing and Results details the execution of the 10 automated verification test suites, a 20-case formal system test results table, performance benchmarks, zero-secret leak audits, and screenshot verification placeholders.",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Chapter 8: Conclusion, Limitations, and Future Scope summarizes the academic and societal contributions of the platform, honestly addresses current technical limitations, and charts out future research directions.",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "References and Appendix provide standard IEEE bibliographical citations, sample API request/response payloads, the complete project source tree, and a faculty demonstration walkthrough script.",
        bold_prefix="• "
    )

    doc.add_page_break()
