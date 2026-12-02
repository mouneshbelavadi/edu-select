import os
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, PageBreak
)
from reportlab.pdfgen import canvas

class EduSelectDocCanvas(canvas.Canvas):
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
        # Top running header at Y=806 pt
        self.setFont('Helvetica', 7.0)
        self.setFillColor(colors.HexColor('#9E9E9E'))
        self.drawString(54, 808, "EDUSELECT  |  Seva First Innovation Challenge 2026")
        self.drawRightString(541, 808, f"Page {self._pageNumber}")
        
        self.setStrokeColor(colors.HexColor('#E0E0E0'))
        self.setLineWidth(0.5)
        self.line(54, 800, 541, 800)

        # Bottom running footer at Y=34 pt
        self.line(54, 46, 541, 46)
        self.setFont('Helvetica', 7.0)
        self.setFillColor(colors.HexColor('#9E9E9E'))
        self.drawCentredString(297.6, 34, "Concept Document — October 2026")
        self.restoreState()


def build_pdf(filename="EduSelect_Concept_Document_Full.pdf"):
    # A4 = 595.28 x 841.89 pt. 54 pt margins = 0.75 in.
    # Usable width: 487.28 pt. Margins: top 48, bottom 48.
    doc = SimpleDocTemplate(
        filename,
        pagesize=A4,
        leftMargin=54,
        rightMargin=54,
        topMargin=48,
        bottomMargin=48
    )

    styles = getSampleStyleSheet()

    # Colors: Dark Navy (#1B4D3E / #17324D) & Slate Dark (#424242)
    primary_color = colors.HexColor('#17324D')
    accent_color = colors.HexColor('#137C8B')
    text_dark = colors.HexColor('#424242')

    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=22,
        leading=26,
        textColor=primary_color,
        alignment=1, # Center
        spaceAfter=2,
        spaceBefore=8
    )

    subtitle_style = ParagraphStyle(
        'DocSubTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=13,
        leading=16,
        textColor=accent_color,
        alignment=1, # Center
        spaceAfter=14
    )

    meta_val = ParagraphStyle(
        'MetaVal',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        textColor=text_dark
    )

    h1_style = ParagraphStyle(
        'Heading1',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=14.5,
        leading=18,
        textColor=primary_color,
        spaceBefore=9,
        spaceAfter=4,
        keepWithNext=True
    )

    h2_style = ParagraphStyle(
        'Heading2',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=14.5,
        textColor=accent_color,
        spaceBefore=7,
        spaceAfter=3,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'Body',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.3,
        leading=13.0,
        textColor=text_dark,
        spaceAfter=5
    )

    bullet_style = ParagraphStyle(
        'Bullet',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.2,
        leading=12.8,
        textColor=text_dark,
        leftIndent=11,
        firstLineIndent=-8,
        spaceAfter=3
    )

    dialogue_style = ParagraphStyle(
        'Dialogue',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=9.0,
        leading=12.5,
        textColor=colors.HexColor('#2E7D32'),
        leftIndent=12,
        spaceAfter=4
    )

    citation_style = ParagraphStyle(
        'Citation',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.2,
        leading=9.5,
        textColor=colors.HexColor('#757575'),
        spaceBefore=10
    )

    story = []

    # ==================== PAGE 1 ====================
    story.append(Paragraph("EDUSELECT", title_style))
    story.append(Paragraph("Your Higher Education & Career Decision Companion", subtitle_style))

    story.append(Paragraph("<b>Challenge</b> &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Seva First Innovation Challenge 2026", meta_val))
    story.append(Spacer(1, 2))
    story.append(Paragraph("<b>Track</b> &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 04 — Shikshit & Kaushal Bharat | Track A — Product & Technology", meta_val))
    story.append(Spacer(1, 2))
    story.append(Paragraph("<b>Focus</b> &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Education Innovation, Skilling & Digital Learning, Career Pathways", meta_val))
    story.append(Spacer(1, 6))

    story.append(Paragraph("What We're Building", h1_style))
    story.append(Paragraph(
        "EduSelect is a web-based platform that pulls together the tools and data students and families actually need to make smart higher education decisions — college discovery, statutory entrance rank prediction, true fee structures, government scholarships, loan affordability, and career pathways — into a single place. On top of that, we're working on a phone-based and web voice assistant so rural and first-generation parents can just speak or call and ask questions in Kannada, Hindi, Telugu, Tamil or English, without needing to navigate complex English-only websites.",
        body_style
    ))
    story.append(Paragraph(
        "The idea is simple: choosing a college after Class 12 or a diploma is one of the biggest financial decisions an Indian family makes. A parent or student shouldn't have to wade through 200-page government PDFs, get misled by private college marketing brochures, or pay cash to shady middlemen just to figure out what college they can get into, what it actually costs, and whether their family can afford it.",
        body_style
    ))

    story.append(Paragraph("1. The Problem", h1_style))
    story.append(Paragraph(
        "We started with a pretty basic observation: the official data students need to make good college decisions exists, but it's scattered, locked in dense government documents, or drowned out by aggressive private advertising.",
        body_style
    ))
    story.append(Paragraph(
        "Want today's cutoff ranks? A 200-page government PDF on the KEA website that crashes on mobile. True college fees? Buried inside State Fee Regulatory Committee gazettes that nobody reads. Scholarship eligibility? Scattered across multiple central and state portals like SSP and NSP. Placement statistics? Glossy private college brochures claiming '100% placements' and Rs. 20+ LPA packages, when official government NIRF filings show median starting salaries are actually Rs. 2.5 to Rs. 3.5 LPA.",
        body_style
    ))
    story.append(Paragraph(
        "This isn't a technology problem — most of this information is already online somewhere. It's an access and usability problem. Every year, over 2.5 lakh students take KCET in Karnataka, and over 4 crore students enroll in higher education across India. A lot of parents, especially in rural taluks or first-generation college families, are comfortable making phone calls and using WhatsApp, but not comfortable navigating complex web apps with long forms and English-only interfaces. They need something that meets them where they are.",
        body_style
    ))

    story.append(Paragraph("2. What's on the Website Right Now", h1_style))
    story.append(Paragraph(
        "The live site is at <b>careers.vtuadda.com</b>. Here's what we've built so far, grouped by how students and families actually explore and evaluate their options.",
        body_style
    ))
    story.append(Paragraph(
        "EduSelect brings essential higher education services like college discovery, entrance rank prediction, true fee auditing, loan stress testing, government scholarships, and career pathways together in one easy-to-use platform.",
        body_style
    ))

    # ==================== PAGE 2 ====================
    story.append(PageBreak())

    story.append(Paragraph("A. College Discovery & Quota Navigation", h2_style))
    story.append(Paragraph(
        "<b>Engineering College Directory</b> — Search and filter across 455 engineering colleges. Filter by location, branch, NIRF rank, fee range, and autonomous status. Includes official KEA college codes so students know exactly which code to enter during option entry.",
        body_style
    ))
    story.append(Paragraph(
        "<b>Pre-University (PU) College Directory</b> — Comprehensive directory of 6,417 Karnataka PU colleges across all 32 districts. Students moving from Class 10 can filter by Science, Commerce, or Arts streams and check nearby institutions.",
        body_style
    ))
    story.append(Paragraph(
        "<b>Medical & Allied Health Directory</b> — 788 medical, dental, pharmacy, and nursing colleges. Shows the breakdown between Government Quota, Private Quota, and Management seats under NEET guidelines.",
        body_style
    ))
    story.append(Paragraph(
        "<b>KCET 2026 Rank & College Predictor</b> — The core engine of the platform. The student enters their Board exam marks (Physics, Chemistry, Math) and KCET exam scores. The system applies the statutory 50:50 composite normalization formula and predicts their rank range based on 1,218 official cutoff rows across 242 engineering colleges.",
        body_style
    ))
    story.append(Paragraph(
        "<b>Category & Reservation Quota Calculator</b> — Factors in Karnataka's reservation matrix (General Merit, 2A, 2B, 3A, 3B, SC, ST) so students see what seats they are legally eligible for, not just open-category cutoffs.",
        body_style
    ))
    story.append(Paragraph(
        "<b>Rural & Kannada Medium Quota Validator</b> — Automatically checks if a student qualifies for Karnataka's 15% Rural Quota or 5% Kannada Medium Quota based on their schooling history, unlocking seats that standard portals miss.",
        body_style
    ))
    story.append(Paragraph(
        "<b>Autonomous vs. Affiliated Filter</b> — Clear separation between autonomous colleges that set their own curricula and VTU-affiliated colleges, helping students understand exam patterns and syllabus differences.",
        body_style
    ))
    story.append(Paragraph(
        "<b>Hostel & Campus Facilities Explorer</b> — Campus details, hostel availability, and verified location mapping so rural students know what living arrangements exist before selecting a college.",
        body_style
    ))
    story.append(Paragraph(
        "<b>Special Category Guidance</b> — Guidance on special reservation categories including NCC, Sports, Defence, and PwD quotas.",
        body_style
    ))

    story.append(Paragraph("B. Decision & Comparison Engines", h2_style))
    story.append(Paragraph(
        "<b>4-Way Side-by-Side Comparison Matrix</b> — Pick up to 4 engineering colleges and compare them side by side on NIRF rank, total fees, branch offerings, campus infrastructure, and official cutoff ranges.",
        body_style
    ))
    story.append(Paragraph(
        "<b>Cutoff Trend Viewer</b> — View historical opening and closing cutoffs across rounds 1, 2, and extended rounds, helping students see whether cutoffs for a specific branch are becoming harder or easier over time.",
        body_style
    ))
    story.append(Paragraph(
        "<b>Medical Comparison Dock</b> — A dedicated comparison view for medical and allied health programs comparing government vs. private seat quotas and fee differences.",
        body_style
    ))
    story.append(Paragraph(
        "<b>Fee Breakdown Viewer</b> — Shows the difference between Government Quota fees, ComedK fees, and Management Quota fees so parents know the price difference between admission routes.",
        body_style
    ))

    story.append(Paragraph("C. Planning & Finance", h2_style))

    # ==================== PAGE 3 ====================
    story.append(PageBreak())

    story.append(Paragraph(
        "<b>Career Explorer</b> — 108 structured career paths mapped across 31 engineering branches and 44 government cadres (KPSC, UPSC, PSU exams, GATE). Shows what jobs a specific degree actually qualifies a student for, rather than vague job titles.",
        body_style
    ))
    story.append(Paragraph(
        "<b>True Cost Auditor</b> — Extracts actual fee schedules from State Fee Regulatory Committee gazettes, showing the hidden laboratory, development, and examination charges that colleges add on top of government tuition fees.",
        body_style
    ))
    story.append(Paragraph(
        "<b>Government Scholarship Finder</b> — Matches students against official central and state scholarship schemes (Karnataka SSP Post-Matric, National Scholarship Portal, PM-YASASVI) based on category, family income, and gender.",
        body_style
    ))
    story.append(Paragraph(
        "<b>Education Loan Stress Test & EMI Analyzer</b> — A financial reality-check tool. Enter the expected loan amount, and the system calculates monthly EMIs against realistic median starting salaries from NIRF Graduate Outcome data, flagging whether loan repayment will consume a dangerous percentage of income.",
        body_style
    ))

    story.append(Paragraph("D. Guidance & Community Support", h2_style))
    story.append(Paragraph(
        "<b>AI Education Counselor</b> — An interactive counselor powered by Google Gemini 2.5 Flash, equipped with candidate-catalog injection so it only recommends colleges that actually exist in our verified database and refuses to invent non-existent cutoffs or seats.",
        body_style
    ))
    story.append(Paragraph(
        "<b>Telegram Counselor Bot</b> — A lightweight Telegram bot interface designed for students in low-bandwidth rural areas who cannot easily load heavy web pages on slow mobile networks.",
        body_style
    ))
    story.append(Paragraph(
        "<b>KEA Document Verification Checklist</b> — A step-by-step checklist of documents required for official counseling verification (Study Certificates, Rural Certificates, Income/Caste Certificates, RD numbers) to prevent disqualification at verification centers.",
        body_style
    ))
    story.append(Paragraph(
        "<b>Student & Parent Discussion Forum</b> — A community section where students can ask questions about specific colleges. Honestly, like most forum features, keeping this active and spam-free is a community challenge rather than a technical one.",
        body_style
    ))
    story.append(Paragraph(
        "<b>State Counseling Direct Links</b> — Verified official links to KEA, JoSAA, and MCC portals so students don't accidentally fall for phishing websites or fraudulent broker portals.",
        body_style
    ))
    story.append(Paragraph(
        "The site has a language selector in the nav bar. The voice agent's regional language support is a separate, dedicated effort.",
        body_style
    ))

    # ==================== PAGE 4 ====================
    story.append(PageBreak())

    story.append(Paragraph("3. The Voice Agent — Our Proposed Addition", h1_style))
    story.append(Paragraph(
        "Here's what motivated this whole project, honestly. We kept coming back to the same question: what about parents and students who won't use a website at all?",
        body_style
    ))
    story.append(Paragraph(
        "A lot of the parents we've spoken to — especially in rural taluks or those from first-generation college families — are perfectly comfortable making a phone call. They call relatives, they call the local high school teacher, they call college desks. But when their child gets a KCET rank, they don't log into an English-only web portal. That's where middlemen step in, charging Rs. 50,000 to Rs. 3,00,000 in cash for 'guaranteed seats,' or stealing login credentials as exposed in the 2024 KCET seat-blocking scam.",
        body_style
    ))
    story.append(Paragraph(
        "So our idea is: give them a phone number to call or a mic button to tap. An AI voice agent picks up, listens to their question in their language (Kannada, Telugu, Hindi, Tamil, or English), looks up the answer from the same verified database the website uses, and reads it back.",
        body_style
    ))
    story.append(Paragraph(
        "<b>No app. No typing. No computer literacy needed beyond speaking.</b>",
        body_style
    ))

    story.append(Paragraph("How a Call Would Work", h2_style))
    story.append(Paragraph("1. Student or parent dials the EduSelect number or taps the mic button", bullet_style))
    story.append(Paragraph("2. Picks or speaks their language", bullet_style))
    story.append(Paragraph("3. Asks their question naturally — 'What college can I get for 32,000 rank in 2A?', 'What is the real fee for CSE at Mandya?', 'Am I eligible for SSP?'", bullet_style))
    story.append(Paragraph("4. The agent checks the relevant cutoff, fee, and scholarship database", bullet_style))
    story.append(Paragraph("5. Reads back the answer and asks if there's a follow-up", bullet_style))
    story.append(Paragraph("6. If requested, sends a printable 1-page Decision Summary Certificate in their language", bullet_style))

    story.append(Paragraph("What Students and Parents Could Ask About", h2_style))
    story.append(Paragraph("&bull; <b>Admission chances</b> — eligible colleges and branches based on rank and quota", bullet_style))
    story.append(Paragraph("&bull; <b>Real 4-year costs</b> — government vs. private quota fees, hostel, and hidden charges", bullet_style))
    story.append(Paragraph("&bull; <b>Placement credibility</b> — whether a college's advertised placement matches NIRF data", bullet_style))
    story.append(Paragraph("&bull; <b>Government scholarships</b> — Karnataka SSP, Post-Matric schemes, eligibility rules", bullet_style))
    story.append(Paragraph("&bull; <b>Loan safety</b> — whether expected starting salary can safely repay a proposed loan", bullet_style))
    story.append(Paragraph("&bull; <b>Counseling warnings</b> — document verification lists and alerts against paying middlemen", bullet_style))

    story.append(Paragraph("Languages", h2_style))
    story.append(Paragraph(
        "We're starting with Kannada, Telugu, Hindi, Tamil and English. The hard part isn't translation — it's understanding how students and parents actually talk. They use local terms, mix languages ('CS seat', 'quota', 'rank'), and have regional accents. Formal language models miss a lot of this. We'll need to train and test with actual spoken queries, not textbook examples.",
        body_style
    ))

    story.append(Paragraph("Example Call", h2_style))
    story.append(Paragraph('Parent: "What is the real fee for Computer Science at Mandya for 28,000 rank in 2A?"', dialogue_style))
    story.append(Paragraph('Agent: "For 28,000 rank in 2A, government quota fee is Rs. 42,000 per year at PESCE Mandya. Total 4-year cost with hostel is around Rs. 3.2 lakh. You also qualify for the Karnataka SSP scholarship. Would you like me to send a summary certificate to your phone?"', dialogue_style))
    story.append(Paragraph("(The fee and cutoff figures are placeholders — the live system would read from the actual database. We're not going to hardcode or guess prices.)", body_style))

    # ==================== PAGE 5 ====================
    story.append(PageBreak())

    story.append(Paragraph("How Website and Voice Work Together", h2_style))
    story.append(Paragraph(
        "Both draw from the same backend. Whether a student checks cutoffs on the website or asks by voice, they should get the same number from the same source. If a parent completes a voice call, the agent can text them a link or generate the printable Decision Summary Certificate in Kannada for offline family review.",
        body_style
    ))

    story.append(Paragraph("4. What Makes This Different", h1_style))
    story.append(Paragraph(
        "We're not building a single-feature app — not just a college list or a basic cutoff calculator or a scholarship blog. Families don't make decisions in those silos. In a single evening, a family needs to know: What college can my child get? What will 4 years actually cost? Can we get a scholarship? Is this college's placement record real? If we take a loan, will it ruin us?",
        body_style
    ))
    story.append(Paragraph(
        "EduSelect covers that complete decision loop in one place.",
        body_style
    ))
    story.append(Paragraph(
        "The voice agent is the other differentiator. Most educational aggregators (Shiksha, Collegedunia) assume smartphone literacy, English fluency, and data connectivity. Their business model relies on selling student phone numbers to private college marketing desks. A voice call works on a Rs. 1,500 feature phone over 2G, in Kannada or Hindi. That's a meaningfully larger, more vulnerable population we can protect.",
        body_style
    ))

    story.append(Paragraph("5. Technical Approach", h1_style))
    story.append(Paragraph("Website", h2_style))
    story.append(Paragraph(
        "Student opens dashboard &rarr; selects stream or enters marks &rarr; platform calculates statutory 50:50 composite score &rarr; queries cutoff tables in PostgreSQL &rarr; displays eligible colleges with true fee, placement credibility, and scholarship breakdown. The current version is built with Next.js 14 App Router, TypeScript, Prisma ORM, and Tailwind CSS, deployed on Vercel with Neon PostgreSQL.",
        body_style
    ))

    story.append(Paragraph("Voice Agent (Proposed)", h2_style))
    story.append(Paragraph(
        "Phone call &rarr; speech-to-text &rarr; question understanding &rarr; query the right data source &rarr; generate response in user's language &rarr; text-to-speech back to user.",
        body_style
    ))
    story.append(Paragraph(
        "We haven't locked in specific providers yet. We're evaluating options for telephony, STT/TTS in Indian languages (such as MeitY's Bhashini ULCA), and the conversational layer. Cost matters — per-minute call charges and per-word API costs add up fast if thousands of students start calling during peak counseling season.",
        body_style
    ))

    story.append(Paragraph("Data Sources We Need to Connect", h2_style))
    story.append(Paragraph("&bull; <b>NIRF Ranking &amp; GO Data:</b> Official NIRF data and Graduate Outcome reports from nirfindia.org to benchmark real median salaries", bullet_style))
    story.append(Paragraph("&bull; <b>KEA Cutoff Gazettes:</b> Historical Round 1, Round 2, and Extended Round cutoffs across all categories and quotas", bullet_style))
    story.append(Paragraph("&bull; <b>Fee Regulatory Committee Orders:</b> Official state gazettes establishing tuition, development, and miscellaneous fee caps", bullet_style))
    story.append(Paragraph("&bull; <b>AICTE &amp; UGC Approval Lists:</b> Official records verifying approved programs and flagging unrecognized colleges", bullet_style))
    story.append(Paragraph("&bull; <b>Government Schemes:</b> Official portals (SSP Karnataka, NSP) — we want to pull directly from source so rules stay current", bullet_style))

    story.append(Paragraph("6. Where Things Actually Stand", h1_style))

    # ==================== PAGE 6 ====================
    story.append(PageBreak())

    story.append(Paragraph(
        "We want to be honest about this because it matters.",
        body_style
    ))

    story.append(Paragraph("What's working:", h2_style))
    story.append(Paragraph("&bull; The website is live and navigable at <b>careers.vtuadda.com</b>. Search, navigation, and all directory pages load and have verified content.", bullet_style))
    story.append(Paragraph("&bull; Verified directories of 455 engineering, 6,417 PU, and 788 medical colleges are active and searchable.", bullet_style))
    story.append(Paragraph("&bull; KCET 2026 rank predictor correctly applies the statutory 50:50 composite normalization formula and matches historical cutoff trends across reservation categories.", bullet_style))
    story.append(Paragraph("&bull; 4-way side-by-side college comparison matrix is functional.", bullet_style))
    story.append(Paragraph("&bull; AI Education Counselor runs on Google Gemini 2.5 Flash, with candidate-catalog injection so it only references verified colleges in our database.", bullet_style))
    story.append(Paragraph("&bull; Career Explorer has 108 career paths and 44 government examination pathways mapped.", bullet_style))

    story.append(Paragraph("What's not working yet:", h2_style))
    story.append(Paragraph("&bull; The voice agent doesn't exist yet. No phone number, no calling service. It's a proposal at this stage.", bullet_style))
    story.append(Paragraph("&bull; The printable Kannada Decision Summary Certificate generator is being templated; the PDF layout pipeline is not yet deployed on the live site.", bullet_style))
    story.append(Paragraph("&bull; 5-Year NIRF Trajectory and Placement Credibility algorithms have been tested on sample colleges, but historical 2021–2025 rank data has not been fully backfilled across all 455 colleges.", bullet_style))
    story.append(Paragraph("&bull; Government Scholarship Finder uses a curated static JSON rule engine; it is not yet wired to a live government SSP API.", bullet_style))
    story.append(Paragraph("&bull; Discussion forum currently has minimal community engagement; keeping it active and moderated is an operational challenge.", bullet_style))

    story.append(Paragraph("What's sample data vs. real data:", h2_style))
    story.append(Paragraph(
        "College names, addresses, KEA college codes, NIRF ranks, and official government-quota cutoff ranks are 100% REAL government data. However, management-quota fee estimates and miscellaneous campus fees for some private institutions are placeholder estimates based on previous year trends. We will not present placeholder figures as official gazetted fees in production.",
        body_style
    ))

    story.append(Paragraph("7. Who This Is For", h1_style))
    story.append(Paragraph(
        "<b>Primary:</b> Students — Pre-University and School Students (Class 10–12), ITI and Polytechnic diploma holders seeking lateral-entry engineering seats, undergraduate college aspirants, and rural or first-generation parents who manage college finances.",
        body_style
    ))
    story.append(Paragraph(
        "<b>Secondary:</b> High school teachers and PU college lecturers doing informal counseling, district Social Welfare officers guiding scholarship applicants, and student welfare organizations fighting admission rackets.",
        body_style
    ))

    story.append(Paragraph("Expected Impact", h2_style))
    story.append(Paragraph("&bull; Less time wasted hunting for admission data across multiple 200-page government PDFs", bullet_style))
    story.append(Paragraph("&bull; Fewer families scammed by fraudulent brokers, credential theft, and seat-blocking syndicates", bullet_style))
    story.append(Paragraph("&bull; Fewer families trapped in unpayable educational loans by providing upfront loan stress tests", bullet_style))

    # ==================== PAGE 7 ====================
    story.append(PageBreak())

    story.append(Paragraph("&bull; Easier access to schemes and subsidies — a lot of eligible students don't apply for SSP scholarships simply because they don't know about them or find the process confusing", bullet_style))
    story.append(Paragraph("&bull; Reaching parents who'll never use an app, through the voice agent", bullet_style))
    story.append(Paragraph(
        "We haven't measured any of this yet. These are our hypotheses, not proven outcomes.",
        body_style
    ))

    story.append(Paragraph("8. Cost", h1_style))
    story.append(Paragraph(
        "We don't have a proper budget yet, and we'd rather say that than make up numbers.",
        body_style
    ))
    story.append(Paragraph(
        "For the student demo phase, we can run on our existing Vercel deployment and free tiers of various APIs. But scaling — especially the voice agent — will need real money.",
        body_style
    ))

    story.append(Paragraph("Things that'll cost money:", h2_style))
    story.append(Paragraph("&bull; Website hosting and domain (minor)", bullet_style))
    story.append(Paragraph("&bull; Database and compute as traffic spikes during KCET counseling season", bullet_style))
    story.append(Paragraph("&bull; Telephony — a dedicated phone number plus per-minute charges for voice calls", bullet_style))
    story.append(Paragraph("&bull; Speech-to-text and text-to-speech in Indian languages (per-word/per-minute pricing)", bullet_style))
    story.append(Paragraph("&bull; AI/LLM usage for the conversational agent", bullet_style))
    story.append(Paragraph("&bull; Testing with actual students and parents in rural PU colleges", bullet_style))
    story.append(Paragraph("&bull; Printing sample vernacular Decision Summary Certificates for workshops", bullet_style))
    story.append(Paragraph("&bull; Ongoing data auditing and verification", bullet_style))

    story.append(Paragraph(
        "The voice agent will be the biggest cost driver. Every call costs money — telephony, STT, TTS, compute. We need to model this per-call cost carefully before committing to a pilot.",
        body_style
    ))

    story.append(Paragraph("9. Rollout Plan", h1_style))
    story.append(Paragraph(
        "<b>Phase 1 — Fix the website.</b> Close the gaps: wire up missing data sources, backfill 5-year NIRF records, remove or clearly label all sample fee data.",
        body_style
    ))
    story.append(Paragraph(
        "<b>Phase 2 — Connect real data.</b> Integrate live fee regulatory orders and government scholarship matrices. Every piece of cutoff and fee data shown should have a source and a timestamp.",
        body_style
    ))
    story.append(Paragraph(
        "<b>Phase 3 — Test with students and parents.</b> Not 'user testing' in a lab. Actual parents and students using the site on their phones in rural taluks. We need feedback on language, layout, what's confusing, what's missing, what they'd actually come back for.",
        body_style
    ))
    story.append(Paragraph(
        "<b>Phase 4 — Build the voice agent.</b> Get a phone number, implement STT/TTS in our target languages, build the conversational flow, test with common counseling questions, add human-expert escalation.",
        body_style
    ))
    story.append(Paragraph(
        "<b>Phase 5 — Small pilot.</b> Selected rural PU colleges or student groups during KCET 2026. Measure: are the cutoff predictions accurate? Do calls complete successfully? Is the fee data fresh? Are families calling back?",
        body_style
    ))
    story.append(Paragraph(
        "<b>Phase 6 — Scale carefully.</b> More locations, more languages, more state counseling systems (TNEA, AP EAPCET). Only after the pilot proves the system works.",
        body_style
    ))

    # ==================== PAGE 8 ====================
    story.append(PageBreak())

    story.append(Paragraph("10. Who We'd Want to Work With", h1_style))
    story.append(Paragraph("&bull; Karnataka Examination Authority (KEA) or counseling officials (for real-time cutoff and seat data)", bullet_style))
    story.append(Paragraph("&bull; Department of Higher Education (Karnataka) (for official guidance against admission fraud)", bullet_style))
    story.append(Paragraph("&bull; State Scholarship Portal (SSP) authorities (for direct, reliable eligibility information)", bullet_style))
    story.append(Paragraph("&bull; Faculty mentors at institutions like The Oxford College of Engineering and IISc Bengaluru (for algorithmic fairness and data validation)", bullet_style))
    story.append(Paragraph("&bull; Telephony and speech-technology providers (for the voice agent)", bullet_style))
    story.append(Paragraph("&bull; Rural PU college principals and student groups (for testing and feedback)", bullet_style))
    story.append(Paragraph("&bull; Privacy and security reviewers (especially for student data protection)", bullet_style))
    story.append(Paragraph(
        "We haven't formalised any partnerships. These are the collaborations we know we'll need.",
        body_style
    ))

    story.append(Paragraph("11. Responsible Use", h1_style))
    story.append(Paragraph(
        "EduSelect is a support tool. It doesn't replace the Karnataka Examination Authority, a high school counselor, a bank, or a government counseling center. A few things we're committed to:",
        body_style
    ))
    story.append(Paragraph(
        "&bull; <b>Show your sources.</b> Every cutoff rank, fee reading, and scholarship detail should say where it came from and when it was last updated. If we can't verify a data point, we won't show it.",
        bullet_style
    ))
    story.append(Paragraph(
        "&bull; <b>Don't guess.</b> The prediction engine and voice counselor should never invent a seat, make up cutoff ranks, or guess at eligibility. If it can't confirm an answer, it says so and offers to connect the student with someone who can help.",
        bullet_style
    ))
    story.append(Paragraph(
        "&bull; <b>Predictions aren't allotments.</b> The KCET rank predictor is a starting point based on historical data. Official seat allotment is strictly determined by KEA counseling rounds.",
        bullet_style
    ))
    story.append(Paragraph(
        "&bull; <b>Be clear about data collection.</b> In strict compliance with the Digital Personal Data Protection (DPDP) Act 2023, we never collect student phone numbers to sell to private college marketing desks. We'll collect only what's needed and store it securely.",
        bullet_style
    ))
    story.append(Paragraph(
        "&bull; <b>Human fallback for serious questions.</b> Complex eligibility disputes, legal quota claims, reservation certificates — these shouldn't end with an AI answer. The system needs a clear path to official KEA help centers.",
        bullet_style
    ))
    story.append(Paragraph(
        "&bull; <b>No fake data in production.</b> Sample records and placeholder fees get clearly marked. We will never present placeholder figures as official gazetted fees.",
        bullet_style
    ))

    story.append(Spacer(1, 12))
    story.append(Paragraph(
        "Sources reviewed: Public EduSelect website (careers.vtuadda.com) and official Seva First theme page (sevafirst.mic.gov.in/themes). Accessed 31 October 2026.",
        citation_style
    ))

    doc.build(story, canvasmaker=EduSelectDocCanvas)
    print(f"Successfully generated {filename}")

if __name__ == '__main__':
    build_pdf()