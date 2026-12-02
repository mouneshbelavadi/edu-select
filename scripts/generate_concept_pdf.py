import os
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
)
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_page_decorations(self, page_count):
        self.saveState()
        # Footer rule at Y=38 (matching demo PDF position)
        self.setStrokeColor(colors.HexColor('#D7E1E8'))
        self.setLineWidth(0.5)
        self.line(54, 38, 541, 38)

        # Footer text
        self.setFont('Helvetica', 7.5)
        self.setFillColor(colors.HexColor('#526579'))
        self.drawString(54, 26, "EDUSELECT INSIGHTS • CONCEPT DOCUMENT • SFIC 2026")
        self.drawRightString(541, 26, f"Page {self._pageNumber}")
        self.restoreState()


def build_pdf(filename="EduSelect_Insights_Concept_Document.pdf"):
    # Page setup: A4 = 595.28 x 841.89 pt. 54 pt margins = 0.75 in.
    # Usable width: 595.28 - 108 = 487.28 pt.
    doc = SimpleDocTemplate(
        filename,
        pagesize=A4,
        leftMargin=54,
        rightMargin=54,
        topMargin=42,
        bottomMargin=45
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=24,
        leading=28,
        textColor=colors.HexColor('#17324D'),
        alignment=1,
        spaceAfter=3
    )

    subtitle_style = ParagraphStyle(
        'DocSubTitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10.5,
        leading=14,
        textColor=colors.HexColor('#526579'),
        alignment=1,
        spaceAfter=11
    )

    tbl_header_style = ParagraphStyle(
        'TblHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=10,
        textColor=colors.HexColor('#526579')
    )

    tbl_cell_style = ParagraphStyle(
        'TblCell',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11.5,
        textColor=colors.HexColor('#17324D')
    )

    banner_style = ParagraphStyle(
        'BannerText',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor('#17324D'),
        alignment=1
    )

    h1_style = ParagraphStyle(
        'SecHeading',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=15,
        textColor=colors.HexColor('#17324D'),
        spaceBefore=7,
        spaceAfter=3,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'BodyDark',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.8,
        leading=12.0,
        textColor=colors.HexColor('#1E2933'),
        spaceAfter=3
    )

    bullet_style = ParagraphStyle(
        'BulletDark',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.7,
        leading=11.8,
        textColor=colors.HexColor('#1E2933'),
        leftIndent=13,
        firstLineIndent=-9,
        spaceAfter=2.8
    )

    note_style = ParagraphStyle(
        'NoteText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.3,
        leading=9.8,
        textColor=colors.HexColor('#526579'),
        spaceBefore=8
    )

    story = []

    # ==================== PAGE 1 ====================
    # Title
    title_text = '<font color="#17324D">EDUSELECT</font> <font color="#137C8B">INSIGHTS</font>'
    story.append(Paragraph(title_text, title_style))
    story.append(Paragraph("An Education Investment Intelligence & Consumer Protection System for Indian Students", subtitle_style))

    # Meta Table (Challenge, Theme, Track)
    table_data = [
        [
            Paragraph("CHALLENGE", tbl_header_style),
            Paragraph("THEME", tbl_header_style),
            Paragraph("TRACK", tbl_header_style)
        ],
        [
            Paragraph("Seva First Innovation Challenge<br/>2026", tbl_cell_style),
            Paragraph("Shikshit & Kaushal Bharat<br/>(Education Innovation & Skilling)", tbl_cell_style),
            Paragraph("Track A &mdash; Product &<br/>Technology", tbl_cell_style)
        ]
    ]
    t = Table(table_data, colWidths=[150, 187, 150])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F3F6F9')),
        ('BOX', (0,0), (-1,-1), 0.75, colors.HexColor('#D7E1E8')),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#D7E1E8')),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t)
    story.append(Spacer(1, 5))

    # Alert / Callout Banner
    banner_data = [[Paragraph(
        "STUDENT CONSUMER PROTECTION PROTOTYPE &bull; NOT AN ACCREDITATION BODY &bull; INDEPENDENT DECISION SUPPORT TOOL &bull; AD-FREE OPEN DATA INTELLIGENCE",
        banner_style
    )]]
    b_table = Table(banner_data, colWidths=[487])
    b_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#EAF4F5')),
        ('BOX', (0,0), (-1,-1), 0.75, colors.HexColor('#B8DDE0')),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(b_table)
    story.append(Spacer(1, 4))

    # 1. Problem Statement
    story.append(Paragraph("1. Problem Statement", h1_style))
    story.append(Paragraph(
        "Over 4 crore Indian students enroll in higher education every year, with more than 2.5 lakh candidates appearing for state exams like KCET in Karnataka alone. Yet, students and parents make this life-changing decision in the dark. Private colleges advertise '100% placements' and high packages on brochures, while real median starting salaries are only Rs. 2.5 to 3.5 LPA. Hidden institutional fees also double the actual cost, pushing families into debt. According to RBI data, education loans suffer a high 3.6% default rate because monthly loan EMIs consume 60% to 90% of fresh graduate salaries. Making things worse, official counseling websites are complex and mostly in English. Unscrupulous middlemen exploit rural and first-generation parents by charging Rs. 50,000 to Rs. 3,00,000 in cash, stealing student logins, or pushing them into substandard or shut-down colleges (as exposed in the 2024 KCET seat-blocking scam). Commercial portals worsen this by selling student phone numbers as sales leads to private colleges.",
        body_style
    ))

    # 2. Proposed Solution
    story.append(Paragraph("2. Proposed Solution", h1_style))
    story.append(Paragraph(
        "EduSelect Insights is a free, web-based education intelligence and consumer protection platform. It treats college selection not like a commercial shopping catalogue, but like an honest family investment. Built using verified public government data (NIRF, AICTE, KEA, and Fee Regulatory Committee orders), the platform provides: a legal 50:50 normalized KCET rank predictor across all category and rural quotas; a True Cost Auditor uncovering 4-year hidden fees; an Education Loan Stress Test calculating debt safety against real starting salaries; and a 1-click government scholarship finder (SSP Karnataka, NSP). To stop middleman fraud, the platform supports regional voice questions in Kannada and Hindi and creates an offline, printable Decision Summary Certificate that gives parents verified facts and clearly warns them never to pay cash to brokers.",
        body_style
    ))

    # 3. Innovation and Differentiation
    story.append(Paragraph("3. Innovation and Differentiation", h1_style))
    story.append(Paragraph(
        "Unlike commercial portals (Shiksha, Collegedunia) that make money by selling student contact numbers to private colleges, EduSelect Insights is completely ad-free, pro-student, and privacy-first. It introduces a Placement Credibility Score that checks college marketing claims against official government NIRF Graduate Outcome data, exposing fake placement figures with simple Green, Amber, and Red flags. Its 5-Year Institutional Health Trajectory tracks multi-year NIRF ranks to warn students about declining or phantom campuses. Its personalized Loan Stress Test tells families whether their expected entry salary can safely pay off their education loan. Coupled with Bhashini-powered voice access in local languages, the platform breaks the language barrier and directly protects first-generation learners.",
        body_style
    ))

    # 4. Technical Approach and Workflow
    story.append(Paragraph("4. Technical Approach and Workflow", h1_style))
    story.append(Paragraph(
        "&bull; <b>Dataset:</b> Verified, structured directory covering 455 engineering, 6,417 pre-university, and 788 medical institutions compiled from official NIRF ranking disclosures, AICTE approval records, and State Fee Regulatory gazettes.",
        bullet_style
    ))
    story.append(Paragraph(
        "&bull; <b>Preparation:</b> Cross-validate institutional codes against official counseling registries, normalize historical cutoff matrices across 1,218 branch-category combinations, and eliminate discrepancies between claimed and reported outcomes.",
        bullet_style
    ))
    story.append(Paragraph(
        "&bull; <b>Model &amp; Logic:</b> Deterministic statutory rank prediction based on Karnataka's 50:50 Board + CET normalization; mathematical financial modeling for 4-year net cost, break-even duration, and loan repayment coverage ratios.",
        bullet_style
    ))
    story.append(Paragraph(
        "&bull; <b>Language &amp; Accessibility:</b> Integrated with MeitY's Bhashini ULCA REST pipeline for automated speech recognition (ASR), neural machine translation (NMT), and text-to-speech (TTS) in regional languages (Kannada and Hindi).",
        bullet_style
    ))
    story.append(Paragraph(
        "&bull; <b>Interface:</b> Built with Next.js 14 App Router, Tailwind CSS, and Neon PostgreSQL, delivering a lightweight, mobile-first interface with instant server-rendered PDF Decision Summary Certificate generation.",
        bullet_style
    ))

    # ==================== PAGE 2 ====================
    story.append(PageBreak())

    # 5. Current Development Status
    story.append(Paragraph("5. Current Development Status", h1_style))
    story.append(Paragraph(
        "EduSelect is an active, functional full-stack web prototype deployed on Next.js 14 with Neon Serverless PostgreSQL and Prisma ORM. The working system includes a verified directory of 455 engineering colleges, an operational KCET composite rank calculator validated against historical cutoff datasets across all reservation quotas, an interactive 4-way side-by-side college comparison matrix, and an AI counseling assistant equipped with candidate-catalog injection to prevent hallucinations. Algorithmic logic and data models for the newly designed financial intelligence modules&mdash;specifically the 5-Year NIRF Trajectory engine, Placement Credibility Score, and Loan Stress Test&mdash;have completed specification and offline testing. Integration of the Bhashini voice interface and the regional-language Decision Summary Certificate generator is actively underway for the upcoming hackathon demonstration.",
        body_style
    ))

    # 6. Expected Beneficiaries and Impact
    story.append(Paragraph("6. Expected Beneficiaries and Impact", h1_style))
    story.append(Paragraph(
        "Beneficiaries span school and pre-university (Class 10-12) students, polytechnic and ITI diploma holders exploring lateral-entry engineering programs, undergraduate aspirants, and rural or first-generation parents. The platform protects families from fraudulent admission syndicates, provides transparent cost projections, and increases adoption of eligible state and central scholarships. Its broader educational value lies in restoring transparency to state admissions, helping reduce education loan default rates, and directing students toward accredited institutions with verified learning outcomes. Long-term socio-economic benefits include mitigating household financial stress and shielding parents from property attachment under coercive loan recovery.",
        body_style
    ))

    # 7. Estimated Cost
    story.append(Paragraph("7. Estimated Cost", h1_style))
    story.append(Paragraph(
        "The prototype has been engineered with <b>Rs. 0 in software licensing costs</b>, utilizing standard open-source technologies (Next.js, TypeScript, PostgreSQL, Tailwind CSS), free cloud infrastructure tiers (Vercel, Neon), and public government data. An estimated modest budget of <b>Rs. 0 to Rs. 3,000</b> covers incidental local hosting, mobile broadband testing across rural networks, and sample printing of vernacular decision certificates for parent usability trials. These are planning estimates for an initial student demonstration, not commercial deployment figures. Production scaling leverages serverless cloud infrastructure, with an estimated operating expenditure of less than Rs. 0.50 per student served.",
        body_style
    ))

    # 8. Implementation and Scalability
    story.append(Paragraph("8. Implementation and Scalability", h1_style))
    story.append(Paragraph(
        "&bull; Complete full integration of the Loan Stress Test, Placement Credibility badge, and printable Kannada Decision Summary Certificate within the active Next.js production codebase.",
        bullet_style
    ))
    story.append(Paragraph(
        "&bull; Conduct structured usability and verification trials with 100+ pre-university students and parents across government PU colleges in Karnataka; incorporate feedback from academic mentors.",
        bullet_style
    ))
    story.append(Paragraph(
        "&bull; Expand database coverage to polytechnic lateral-entry pathways and integrate admission frameworks from neighboring southern states (TNEA Tamil Nadu, AP EAPCET).",
        bullet_style
    ))
    story.append(Paragraph(
        "&bull; Implement rigorous data privacy and security safeguards in strict compliance with the Digital Personal Data Protection (DPDP) Act 2023, prohibiting all user tracking, data profiling, or lead-generation sales.",
        bullet_style
    ))

    # 9. Potential Adopters and Support Needed
    story.append(Paragraph("9. Potential Adopters and Support Needed", h1_style))
    story.append(Paragraph(
        "Potential collaborators and institutional adopters include the Karnataka Examination Authority (KEA), the Department of Higher Education (Karnataka), State Higher Education Councils, VTU-affiliated institutions, and district career guidance cells. The student team seeks faculty mentorship from institutions such as The Oxford College of Engineering and IISc Bengaluru in algorithmic fairness, statistical validation, and public-interest technology design. Desired institutional support includes access to unified state scholarship endpoints (State Scholarship Portal - SSP Karnataka) and anonymized higher-education employment outcome data. These are proposed opportunities; no formal partnership or official endorsement is claimed.",
        body_style
    ))

    # 10. Responsible Use and Limitations
    story.append(Paragraph("10. Responsible Use and Limitations", h1_style))
    story.append(Paragraph(
        "EduSelect Insights is an educational decision-support prototype and does not function as an official counseling authority, seat allotment body, or statutory regulator. Rank predictions and cutoff boundaries represent statistical approximations based on historical counseling data and public NIRF metrics; formal seat allotment is strictly governed by competent statutory bodies (KEA, JoSAA, MCC). The platform does not guarantee admission or future salary compensation. Its dedicated objective is to empower families with transparent, independent facts to encourage objective evaluation and prevent predatory debt.",
        body_style
    ))

    story.append(Spacer(1, 6))
    story.append(Paragraph(
        "<b>Project basis:</b> EduSelect Insights open codebase and public datasets (NIRF, AICTE, KEA, FRA). Developed for Seva First Innovation Challenge 2026. Before submission, add the names of all four team members and verify the current implementation status.",
        note_style
    ))

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"Successfully generated {filename}")

if __name__ == '__main__':
    build_pdf()
