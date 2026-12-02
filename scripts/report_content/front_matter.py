from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from .helpers import (
    add_body_paragraph, add_styled_table,
    COLOR_PRIMARY, COLOR_SECONDARY, COLOR_TEXT, COLOR_MUTED
)

def render_front_matter(doc):
    # ========================================================
    # 1. COVER PAGE
    # ========================================================
    p_vtu_header = doc.add_paragraph()
    p_vtu_header.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_vtu_header.paragraph_format.space_before = Pt(12)
    p_vtu_header.paragraph_format.space_after = Pt(2)
    r1 = p_vtu_header.add_run("VISVESVARAYA TECHNOLOGICAL UNIVERSITY\n")
    r1.font.name = 'Times New Roman'
    r1.font.size = Pt(15)
    r1.font.bold = True
    r1.font.color.rgb = COLOR_PRIMARY
    
    r2 = p_vtu_header.add_run("Jnana Sangama, Belagavi - 590018, Karnataka, India\n")
    r2.font.name = 'Times New Roman'
    r2.font.size = Pt(11)
    r2.font.color.rgb = COLOR_MUTED

    p_logo = doc.add_paragraph()
    p_logo.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_logo.paragraph_format.space_before = Pt(18)
    p_logo.paragraph_format.space_after = Pt(18)
    r_logo = p_logo.add_run("[ VTU INSTITUTIONAL EMBLEM ]")
    r_logo.font.name = 'Times New Roman'
    r_logo.font.size = Pt(12)
    r_logo.font.bold = True
    r_logo.font.color.rgb = COLOR_SECONDARY

    p_proj = doc.add_paragraph()
    p_proj.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_proj.paragraph_format.space_after = Pt(4)
    r_t1 = p_proj.add_run("A FINAL YEAR PROJECT REPORT (PHASE-II) ON\n")
    r_t1.font.name = 'Times New Roman'
    r_t1.font.size = Pt(11)
    r_t1.font.bold = True
    
    r_title = p_proj.add_run("EDUDISCOVERY / EDUSELECT:\nPAN-INDIA HIGHER EDUCATION DISCOVERY &\nALGORITHMIC CAREER GUIDANCE ECOSYSTEM")
    r_title.font.name = 'Times New Roman'
    r_title.font.size = Pt(16)
    r_title.font.bold = True
    r_title.font.color.rgb = COLOR_PRIMARY

    p_sub = doc.add_paragraph()
    p_sub.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_sub.paragraph_format.space_before = Pt(12)
    p_sub.paragraph_format.space_after = Pt(12)
    r_sub = p_sub.add_run(
        "Submitted in partial fulfillment of the requirements for the award of the degree of\n"
        "BACHELOR OF ENGINEERING\nIN\nARTIFICIAL INTELLIGENCE & MACHINE LEARNING"
    )
    r_sub.font.name = 'Times New Roman'
    r_sub.font.size = Pt(11)
    r_sub.font.bold = True

    p_stud = doc.add_paragraph()
    p_stud.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_stud.paragraph_format.space_before = Pt(10)
    p_stud.paragraph_format.space_after = Pt(16)
    r_s1 = p_stud.add_run("Submitted by:\n")
    r_s1.font.name = 'Times New Roman'
    r_s1.font.size = Pt(11)
    r_s1.font.italic = True
    
    r_name = p_stud.add_run("MOUNESH E BELAVADI\n")
    r_name.font.name = 'Times New Roman'
    r_name.font.size = Pt(13)
    r_name.font.bold = True
    r_name.font.color.rgb = COLOR_PRIMARY
    
    r_usn = p_stud.add_run("USN: [USN]\n\n")
    r_usn.font.name = 'Times New Roman'
    r_usn.font.size = Pt(12)
    r_usn.font.bold = True
    
    r_guide = p_stud.add_run("Under the Guidance of:\n[Guide Name]\n[Designation], Department of AI & ML")
    r_guide.font.name = 'Times New Roman'
    r_guide.font.size = Pt(11)
    r_guide.font.italic = True

    p_dept = doc.add_paragraph()
    p_dept.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_dept.paragraph_format.space_before = Pt(16)
    p_dept.paragraph_format.space_after = Pt(0)
    r_d1 = p_dept.add_run(
        "DEPARTMENT OF ARTIFICIAL INTELLIGENCE & MACHINE LEARNING\n"
        "THE OXFORD COLLEGE OF ENGINEERING\n"
        "Hosur Road, Bommanahalli, Bengaluru - 560068\n"
        "Academic Year: 2026 - 2027"
    )
    r_d1.font.name = 'Times New Roman'
    r_d1.font.size = Pt(11)
    r_d1.font.bold = True
    r_d1.font.color.rgb = COLOR_PRIMARY

    doc.add_page_break()

    # ========================================================
    # 2. CERTIFICATE PAGE
    # ========================================================
    p_cert_head = doc.add_paragraph()
    p_cert_head.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_cert_head.paragraph_format.space_before = Pt(18)
    p_cert_head.paragraph_format.space_after = Pt(4)
    r_c1 = p_cert_head.add_run("THE OXFORD COLLEGE OF ENGINEERING\n")
    r_c1.font.name = 'Times New Roman'
    r_c1.font.size = Pt(14)
    r_c1.font.bold = True
    r_c1.font.color.rgb = COLOR_PRIMARY
    
    r_c2 = p_cert_head.add_run("DEPARTMENT OF ARTIFICIAL INTELLIGENCE & MACHINE LEARNING\n")
    r_c2.font.name = 'Times New Roman'
    r_c2.font.size = Pt(12)
    r_c2.font.bold = True
    
    r_c3 = p_cert_head.add_run("Hosur Road, Bommanahalli, Bengaluru - 560068\n\nCERTIFICATE")
    r_c3.font.name = 'Times New Roman'
    r_c3.font.size = Pt(15)
    r_c3.font.bold = True
    r_c3.font.color.rgb = COLOR_PRIMARY

    add_body_paragraph(
        doc,
        "This is to certify that the project work entitled \"EduSelect: Pan-India Higher Education Discovery & Algorithmic Career Guidance Ecosystem\" "
        "is a bonafide work carried out by MOUNESH E BELAVADI (USN: [USN]) in partial fulfillment for the award of Bachelor of Engineering in "
        "Artificial Intelligence & Machine Learning of Visvesvaraya Technological University, Belagavi, during the academic year 2026-2027. "
        "It is certified that all corrections and suggestions indicated for Internal Assessment have been incorporated in the report deposited in the departmental library. "
        "The project report has been approved as it satisfies the academic requirements in respect of project work prescribed for the said degree."
    )

    doc.add_paragraph().paragraph_format.space_after = Pt(28)

    # Signature table
    sig_headers = ["Guide", "Head of Department", "Principal"]
    sig_rows = [
        ["\n\n__________________\n[Guide Name]\n[Designation], Dept. of AI&ML",
         "\n\n__________________\n[HOD Name]\nProfessor & Head, Dept. of AI&ML",
         "\n\n__________________\n[Principal Name]\nPrincipal, TOCE"]
    ]
    add_styled_table(doc, sig_headers, sig_rows, col_widths=[2.0, 2.0, 2.0])

    p_exam = doc.add_paragraph()
    p_exam.paragraph_format.space_before = Pt(20)
    p_exam.paragraph_format.space_after = Pt(10)
    r_ex = p_exam.add_run("External Viva-Voce Examination Committee:")
    r_ex.font.name = 'Times New Roman'
    r_ex.font.size = Pt(11)
    r_ex.font.bold = True

    exam_headers = ["Examiner Designation", "Name of the Examiner", "Signature with Date"]
    exam_rows = [
        ["Internal Examiner", "[Internal Examiner Name]", "_________________________"],
        ["External Examiner", "[External Examiner Name]", "_________________________"]
    ]
    add_styled_table(doc, exam_headers, exam_rows, col_widths=[1.8, 2.2, 2.0])

    doc.add_page_break()

    # ========================================================
    # 3. DECLARATION
    # ========================================================
    p_dec = doc.add_paragraph()
    p_dec.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_dec.paragraph_format.space_before = Pt(20)
    p_dec.paragraph_format.space_after = Pt(14)
    r_d = p_dec.add_run("DECLARATION")
    r_d.font.name = 'Times New Roman'
    r_d.font.size = Pt(15)
    r_d.font.bold = True
    r_d.font.color.rgb = COLOR_PRIMARY

    add_body_paragraph(
        doc,
        "I, Mounesh E Belavadi (USN: [USN]), student of Eighth Semester B.E. in the Department of Artificial Intelligence & Machine Learning, "
        "The Oxford College of Engineering, Bengaluru, hereby declare that the project work entitled \"EduSelect: Pan-India Higher Education Discovery & "
        "Algorithmic Career Guidance Ecosystem\" has been independently executed by me under the supervision and guidance of [Guide Name], Department of AI & ML. "
        "This project report is being submitted to Visvesvaraya Technological University, Belagavi, in partial fulfillment of the requirements for the award of the "
        "Degree of Bachelor of Engineering in Artificial Intelligence & Machine Learning for the academic year 2026-2027."
    )
    add_body_paragraph(
        doc,
        "I further declare that this report has not been submitted previously to this or any other university or institution for the award of any degree, "
        "diploma, or other similar academic recognition. All sources of literature, datasets, APIs, and frameworks utilized during the development of this project "
        "have been duly cited and acknowledged in accordance with academic integrity and ethical guidelines."
    )

    p_sig = doc.add_paragraph()
    p_sig.paragraph_format.space_before = Pt(36)
    p_sig.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r_s = p_sig.add_run("______________________________\nMOUNESH E BELAVADI\nUSN: [USN]\nPlace: Bengaluru\nDate: 15-10-2026")
    r_s.font.name = 'Times New Roman'
    r_s.font.size = Pt(11)
    r_s.font.bold = True

    doc.add_page_break()

    # ========================================================
    # 4. ACKNOWLEDGEMENT
    # ========================================================
    p_ack = doc.add_paragraph()
    p_ack.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_ack.paragraph_format.space_before = Pt(20)
    p_ack.paragraph_format.space_after = Pt(14)
    r_a = p_ack.add_run("ACKNOWLEDGEMENT")
    r_a.font.name = 'Times New Roman'
    r_a.font.size = Pt(15)
    r_a.font.bold = True
    r_a.font.color.rgb = COLOR_PRIMARY

    add_body_paragraph(
        doc,
        "The satisfaction and euphoria that accompany the successful completion of any task would be incomplete without expressing sincere gratitude "
        "to the individuals whose constant guidance, intellectual mentorship, and encouragement made this endeavor possible."
    )
    add_body_paragraph(
        doc,
        "First and foremost, I express my deep sense of gratitude to our respected Principal, [Principal Name], The Oxford College of Engineering, "
        "for providing an excellent institutional environment, state-of-the-art infrastructural facilities, and administrative support throughout the course of study."
    )
    add_body_paragraph(
        doc,
        "I record my profound indebtedness and sincere respect to [HOD Name], Professor and Head, Department of Artificial Intelligence & Machine Learning, "
        "for his constant motivation, academic encouragement, and insightful feedback during various departmental project evaluation milestones."
    )
    add_body_paragraph(
        doc,
        "I am exceedingly grateful to my project guide, [Guide Name], Department of AI & ML, whose astute technical criticism, pedagogical support, "
        "and meticulous scrutiny guided the algorithmic formulation, hallucination-guarding architecture, and software implementation of this platform."
    )
    add_body_paragraph(
        doc,
        "I also thank all teaching and technical staff members of the Department of Artificial Intelligence & Machine Learning for their kind assistance. "
        "Lastly, I extend my heartfelt gratitude to my parents and friends for their enduring patience, moral support, and blessings throughout my engineering education."
    )

    doc.add_page_break()

    # ========================================================
    # 5. ABSTRACT (~250 words)
    # ========================================================
    p_abs = doc.add_paragraph()
    p_abs.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_abs.paragraph_format.space_before = Pt(20)
    p_abs.paragraph_format.space_after = Pt(14)
    r_ab = p_abs.add_run("ABSTRACT")
    r_ab.font.name = 'Times New Roman'
    r_ab.font.size = Pt(15)
    r_ab.font.bold = True
    r_ab.font.color.rgb = COLOR_PRIMARY

    add_body_paragraph(
        doc,
        "EduSelect (careers.vtuadda.com) is an open-access, full-stack higher education discovery and algorithmic career guidance platform engineered "
        "to eliminate predatory commercial monetization, algorithmic bias, and information asymmetry across the Indian secondary and tertiary educational landscape. "
        "Operating on a modern reactive stack comprising Next.js 14 App Router, TypeScript, Neon Serverless PostgreSQL, Prisma ORM, and Google Gemini AI, "
        "the platform unifies verified relational datasets spanning 455 real engineering colleges across all 28 Indian States, 6,417 Karnataka Pre-University colleges "
        "across 32 educational districts, 1,638 medical and allied health science institutes across 11 disciplines, 1,218 Karnataka Examination Authority (KEA) "
        "cutoff matrix entries, and 211 dynamic career trajectories pre-rendered via Static Site Generation (SSG)."
    )
    add_body_paragraph(
        doc,
        "The system incorporates three primary technical innovations: (1) a deterministic KEA 50:50 composite-score normalization rank predictor that evaluates "
        "board PCM marks alongside entrance test percentiles, providing category-specific cutoff forecasting across General Merit and reservation pools; "
        "(2) a hallucination-guarded AI career counsellor utilizing candidate-catalogue injection, strict whitelist validation, and National Medical Commission (NMC) "
        "statutory guardrails to prevent fabricated admissions advice; and (3) an isolated multi-college comparison engine maintaining strict boundary separation "
        "between technical engineering and health sciences. The production implementation is validated through a 10-suite automated verification runner demonstrating "
        "100% schema integrity, zero secret leakage, and serverless edge deployment on Netlify with Neon pooled database connectivity."
    )

    p_kw = doc.add_paragraph()
    p_kw.paragraph_format.space_before = Pt(12)
    r_k1 = p_kw.add_run("Keywords: ")
    r_k1.font.name = 'Times New Roman'
    r_k1.font.size = Pt(11)
    r_k1.font.bold = True
    r_k2 = p_kw.add_run(
        "Higher Education Discovery, KCET Rank Predictor, KEA 50:50 Composite Normalization, "
        "Hallucination-Guarded LLM, Candidate-Catalogue Ingestion, Next.js 14, Neon PostgreSQL, Prisma ORM."
    )
    r_k2.font.name = 'Times New Roman'
    r_k2.font.size = Pt(11)
    r_k2.font.italic = True

    doc.add_page_break()

    # ========================================================
    # 6. TABLE OF CONTENTS
    # ========================================================
    p_toc = doc.add_paragraph()
    p_toc.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_toc.paragraph_format.space_before = Pt(16)
    p_toc.paragraph_format.space_after = Pt(12)
    r_tc = p_toc.add_run("TABLE OF CONTENTS")
    r_tc.font.name = 'Times New Roman'
    r_tc.font.size = Pt(15)
    r_tc.font.bold = True
    r_tc.font.color.rgb = COLOR_PRIMARY

    toc_headers = ["Chapter", "Title", "Page No."]
    toc_data = [
        ["", "Declaration", "iii"],
        ["", "Certificate", "iv"],
        ["", "Acknowledgement", "v"],
        ["", "Abstract", "vi"],
        ["", "List of Figures", "viii"],
        ["", "List of Tables", "ix"],
        ["1", "INTRODUCTION", "1"],
        ["1.1", "Background & Context of Indian Higher Education", "1"],
        ["1.2", "Motivation", "3"],
        ["1.3", "Problem Statement", "4"],
        ["1.4", "Objectives of the Project", "5"],
        ["1.5", "Scope of the Platform", "6"],
        ["1.6", "Organization of the Report", "7"],
        ["2", "LITERATURE SURVEY", "8"],
        ["2.1", "Commercial Aggregators and Lead-Generation Portals", "8"],
        ["2.2", "Government Counseling Portals and Information Latency", "10"],
        ["2.3", "National Institutional Ranking Framework (NIRF) Methodology", "12"],
        ["2.4", "Generative LLMs and Hallucination in Counseling", "14"],
        ["2.5", "Psychometric Typology and Career Navigation Frameworks", "16"],
        ["2.6", "Comparative Analysis of Existing Systems vs EduSelect", "18"],
        ["2.7", "Identified Research and Engineering Gap", "20"],
        ["3", "SYSTEM REQUIREMENTS AND ANALYSIS", "22"],
        ["3.1", "Functional Requirements Specification", "22"],
        ["3.2", "Non-Functional Requirements Specification", "25"],
        ["3.3", "Hardware Requirements", "27"],
        ["3.4", "Software Requirements and Environment", "28"],
        ["3.5", "Feasibility Study", "29"],
        ["4", "SYSTEM DESIGN", "32"],
        ["4.1", "High-Level System Architecture", "32"],
        ["4.2", "Data Flow Modeling (DFD Level 0 & Level 1)", "35"],
        ["4.3", "Entity-Relationship Modeling (Prisma Schema)", "39"],
        ["4.4", "Use Case Modeling", "42"],
        ["4.5", "Page Flow and State Transition Modeling", "44"],
        ["5", "METHODOLOGY AND ALGORITHMS", "47"],
        ["5.1", "KEA KCET 2026 Composite-Score Rank Predictor", "47"],
        ["5.2", "Hallucination-Guarded AI Career & College Counsellor", "51"],
        ["5.3", "Search, Filter, Sort and Relational Linking Engine", "55"],
        ["5.4", "Security, Rate Limiting and Access Control Architecture", "58"],
        ["6", "IMPLEMENTATION", "61"],
        ["6.1", "Technology Stack and Environmental Configuration", "61"],
        ["6.2", "Module-Wise Codebase Implementation", "64"],
        ["6.3", "Key Code Listings and Algorithmic Analysis", "70"],
        ["6.4", "Database Persistence: Neon Serverless PostgreSQL", "74"],
        ["6.5", "Serverless Deployment on Netlify Infrastructure", "76"],
        ["7", "TESTING AND RESULTS", "78"],
        ["7.1", "Automated Pre-Deploy Verification Suites", "78"],
        ["7.2", "Formal System Test Cases Table", "81"],
        ["7.3", "Performance Benchmarks and SSG Compilation Metrics", "84"],
        ["7.4", "Security Audit and Zero-Secret Leak Scanner", "86"],
        ["7.5", "Interface Verification and Screenshot Placeholders", "87"],
        ["8", "CONCLUSION, LIMITATIONS, AND FUTURE SCOPE", "90"],
        ["8.1", "Conclusion", "90"],
        ["8.2", "Honest Technical Limitations", "91"],
        ["8.3", "Future Research and Engineering Scope", "92"],
        ["", "REFERENCES (IEEE Style)", "94"],
        ["", "APPENDIX A: Sample API Payloads", "97"],
        ["", "APPENDIX B: Complete Source Code File Tree", "100"],
        ["", "APPENDIX C: System Demonstration Script", "102"]
    ]
    add_styled_table(doc, toc_headers, toc_data, col_widths=[0.9, 4.3, 0.8])

    doc.add_page_break()

    # ========================================================
    # 7. LIST OF FIGURES & TABLES
    # ========================================================
    p_lof = doc.add_paragraph()
    p_lof.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_lof.paragraph_format.space_before = Pt(16)
    p_lof.paragraph_format.space_after = Pt(12)
    r_lf = p_lof.add_run("LIST OF FIGURES")
    r_lf.font.name = 'Times New Roman'
    r_lf.font.size = Pt(15)
    r_lf.font.bold = True
    r_lf.font.color.rgb = COLOR_PRIMARY

    lof_headers = ["Figure No.", "Figure Title", "Page No."]
    lof_data = [
        ["Figure 4.1", "EduSelect High-Level Three-Tier System Architecture", "33"],
        ["Figure 4.2", "Data Flow Diagram Level 0 (Context Level Diagram)", "36"],
        ["Figure 4.3", "Data Flow Diagram Level 1 (Decomposed Subsystems)", "38"],
        ["Figure 4.4", "Entity-Relationship Diagram Derived from Prisma Schema", "40"],
        ["Figure 4.5", "UML System Use Case Diagram across Primary Actors", "43"],
        ["Figure 4.6", "Page Flow and Navigation State Transition Diagram", "45"],
        ["Figure 5.1", "KCET 2026 50:50 Composite Normalization & Bracket Flowchart", "49"],
        ["Figure 5.2", "Hallucination-Guarded AI Counsellor Ingestion Pipeline", "53"],
        ["Figure 7.1", "[Screenshot: Home Landing Hub & Quick Navigation]", "87"],
        ["Figure 7.2", "[Screenshot: Engineering Colleges Directory & Multi-Filter]", "87"],
        ["Figure 7.3", "[Screenshot: KCET 2026 Composite Score Predictor View]", "88"],
        ["Figure 7.4", "[Screenshot: Pre-University Colleges Directory View]", "88"],
        ["Figure 7.5", "[Screenshot: Karnataka Medical & Allied Health Seats Directory]", "89"],
        ["Figure 7.6", "[Screenshot: AI Career & College Counsellor Interactive Chat]", "89"],
        ["Figure 7.7", "[Screenshot: 4-Way Side-by-Side College Comparison Matrix]", "90"]
    ]
    add_styled_table(doc, lof_headers, lof_data, col_widths=[1.2, 4.0, 0.8])

    doc.add_paragraph().paragraph_format.space_after = Pt(16)

    p_lot = doc.add_paragraph()
    p_lot.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_lot.paragraph_format.space_before = Pt(16)
    p_lot.paragraph_format.space_after = Pt(12)
    r_lt = p_lot.add_run("LIST OF TABLES")
    r_lt.font.name = 'Times New Roman'
    r_lt.font.size = Pt(15)
    r_lt.font.bold = True
    r_lt.font.color.rgb = COLOR_PRIMARY

    lot_headers = ["Table No.", "Table Title", "Page No."]
    lot_data = [
        ["Table 1.1", "Target User Groups and Feature Utilization Matrix", "6"],
        ["Table 2.1", "Comprehensive Feature Comparison: Commercial Platforms vs EduSelect", "19"],
        ["Table 3.1", "Hardware Requirements for Development, Deployment, and Clients", "27"],
        ["Table 3.2", "Software Requirements and Framework Dependencies", "28"],
        ["Table 5.1", "KEA KCET Historical Rank Bracket Interpolation Mapping", "48"],
        ["Table 5.2", "Quota Adjustments and Effective Cutoff Multipliers", "50"],
        ["Table 6.1", "Complete Production Technology Stack and Package Versions", "62"],
        ["Table 7.1", "Automated Pre-Deploy Verification Suites Execution Summary", "79"],
        ["Table 7.2", "System Verification Test Cases and Execution Results", "82"]
    ]
    add_styled_table(doc, lot_headers, lot_data, col_widths=[1.2, 4.0, 0.8])

    doc.add_page_break()
