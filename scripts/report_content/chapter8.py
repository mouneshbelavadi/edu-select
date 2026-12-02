from docx.shared import Pt
from .helpers import (
    add_chapter_title, add_heading_1, add_heading_2,
    add_body_paragraph, add_bullet_point
)

def render_chapter_8(doc):
    add_chapter_title(doc, "8", "CONCLUSION, LIMITATIONS, AND FUTURE SCOPE")

    add_heading_1(doc, "8.1 Conclusion")
    add_body_paragraph(
        doc,
        "The EduSelect platform (careers.vtuadda.com) represents a major engineering and societal milestone in the democratization "
        "of higher education discovery and career guidance in India. Built as an open-access, non-commercial public interest software ecosystem, "
        "the project decisively eliminates the exploitative data monetization, commercial sponsorship bias, and information asymmetry that have "
        "characterized commercial college listing portals for over a decade."
    )
    add_body_paragraph(
        doc,
        "By operationalizing Next.js 14 App Router, TypeScript, Neon Serverless PostgreSQL, Prisma ORM, and Google Gemini AI, EduSelect unifies "
        "an unprecedented volume of verified educational data: 455 real engineering colleges across all 28 Indian States, 6,417 Karnataka Pre-University "
        "colleges across 32 educational districts, 1,638 medical and allied health science colleges across 11 health disciplines, 1,218 KEA UGCET cutoff "
        "records across 250 colleges, and 211 dynamic career trajectories pre-rendered via Static Site Generation (SSG). "
        "The platform's three core algorithmic contributions—the deterministic KEA 50:50 composite score rank predictor, the hallucination-guarded "
        "candidate-catalogue AI counseling architecture, and the domain-isolated college comparison engine—provide Indian students and parents "
        "with an objective, statutory-compliant decision engine at zero financial cost."
    )

    add_heading_1(doc, "8.2 Honest Technical Limitations")
    add_body_paragraph(
        doc,
        "In maintaining the highest standards of academic integrity, the following technical and operational limitations of the current implementation "
        "must be acknowledged:"
    )
    add_bullet_point(
        doc,
        "Reliance on Historical Cutoff Baselines: The KCET rank prediction engine calculates admission probabilities based on historical 2024-2025/2026 closing rank cutoffs. In real-world counseling, closing cutoffs fluctuate annually based on candidate cohort sizes, seat additions by AICTE/VTU, paper difficulty normalization, and student branch preference shifts (e.g., surging demand for AI/Data Science vs. Core branches).",
        bold_prefix="1. "
    )
    add_bullet_point(
        doc,
        "Dependency on External Cloud AI APIs: The conversational AI counselor utilizes the Google Gemini API (v1beta). While protected by sliding-window rate limiters and serverless timeouts, the system remains subject to external API availability and developer quota constraints (15 requests per minute on the free tier). The rule-based fallback mitigates this but cannot generate arbitrary open-ended text.",
        bold_prefix="2. "
    )
    add_bullet_point(
        doc,
        "Static Dataset Synchronization Latency: Because core institutional repositories are bundled as pre-compiled static JSON files for zero-latency SSG delivery, mid-counseling seat additions or fee revisions published by KEA require rebuilding and redeploying the application bundle rather than updating dynamically via a CMS interface.",
        bold_prefix="3. "
    )
    add_bullet_point(
        doc,
        "Lack of Native Multi-Lingual Support: The current web interface is rendered in English. While the AI counselor can parse multilingual input, a localized vernacular interface (specifically Kannada for Karnataka state rural students) is not yet fully deployed.",
        bold_prefix="4. "
    )

    add_heading_1(doc, "8.3 Future Research and Engineering Scope")
    add_body_paragraph(
        doc,
        "The architectural foundation established by EduSelect enables several high-impact future enhancements:"
    )
    add_bullet_point(
        doc,
        "Real-Time KEA / MCC Webhook Integration: Developing automated web scrapers and statutory webhook listeners to synchronize seat vacancies and round-by-round cutoff shifts during live counseling cycles, eliminating manual data ingestion.",
        bold_prefix="1. "
    )
    add_bullet_point(
        doc,
        "Fine-Tuned Specialized Regional LLM: Fine-tuning an open-source lightweight foundational model (e.g., Llama 3 8B or Mistral 7B) explicitly on KEA counseling bulletins, NMC medical gazettes, and VTU academic regulations. Deploying this model locally on serverless compute would achieve complete independence from commercial third-party AI APIs.",
        bold_prefix="2. "
    )
    add_bullet_point(
        doc,
        "Full Vernacular Localization & Voice Interface: Implementing comprehensive multi-lingual support (Kannada, Hindi, Tamil, Telugu) with speech-to-text integration, enabling rural students with limited English literacy to receive voice-assisted admissions counseling.",
        bold_prefix="3. "
    )
    add_bullet_point(
        doc,
        "Automated WhatsApp Business Notification Gateway: Extending the Telegram bot architecture to the WhatsApp Business API to deliver automated cutoff alerts, option-entry deadline reminders, and personalized seat allotment updates directly to parents' smartphones.",
        bold_prefix="4. "
    )
    add_bullet_point(
        doc,
        "Verified Alumni Mentorship Network: Establishing an authenticated peer-to-peer communication bridge connecting prospective aspirants with verified enrolled engineering and medical seniors across premier VTU and autonomous institutions.",
        bold_prefix="5. "
    )

    doc.add_page_break()
