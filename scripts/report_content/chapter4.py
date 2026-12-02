import os
from docx.shared import Pt
from .helpers import (
    add_chapter_title, add_heading_1, add_heading_2,
    add_body_paragraph, add_bullet_point, add_figure
)

FIG_DIR = os.path.abspath("docs/project_report/figures")

def render_chapter_4(doc):
    add_chapter_title(doc, "4", "SYSTEM DESIGN")

    add_heading_1(doc, "4.1 High-Level Architecture")
    add_body_paragraph(
        doc,
        "EduSelect is architected around a modern, decoupled three-tier system topology engineered specifically for high availability, "
        "sub-second latency, and zero runtime infrastructure maintenance. As depicted in Figure 4.1, the three tiers comprise the "
        "Client Presentation Tier, the Application Logic & Serverless Tier (Next.js 14 App Router on Netlify), and the Data Persistence "
        "& External Service Tier (Neon Serverless PostgreSQL and Google Gemini AI Studio)."
    )

    # Embed Figure 4.1
    fig_4_1_path = os.path.join(FIG_DIR, "Figure_4_1_System_Architecture.png")
    add_figure(doc, fig_4_1_path, "Figure 4.1: EduSelect High-Level Three-Tier System Architecture", width_inches=6.0)

    add_heading_2(doc, "4.1.1 Client Presentation Tier")
    add_body_paragraph(
        doc,
        "The client presentation tier delivers an interactive, accessible user experience across web browsers and mobile chat applications. "
        "On the web, client components are constructed using React 18 and Tailwind CSS, leveraging Zustand for lightweight client-side state "
        "management (e.g., managing the comparison dock and saved bookmark drawer) and SWR for stale-while-revalidate data fetching. "
        "Concurrently, the platform provides a dedicated messaging interface via the official Telegram Bot API, allowing mobile users to execute "
        "rank predictions and retrieve career timelines through interactive slash commands."
    )

    add_heading_2(doc, "4.1.2 Application Logic & Serverless Tier")
    add_body_paragraph(
        doc,
        "The application tier is hosted on Netlify's globally distributed edge network using the Next.js 14 App Router. "
        "This layer handles static page generation, server-side data fetching, and secure API execution. Key subsystems include: "
        "(1) NextAuth.js JWT session handling with salted bcrypt password hashing; (2) In-memory sliding-window IP rate limiting; "
        "(3) The KEA 50:50 composite score cutoff prediction engine; (4) Multi-entity fuzzy search scoring; and (5) The hallucination-guarded "
        "AI orchestration pipeline that interfaces with Google Gemini AI."
    )

    add_heading_2(doc, "4.1.3 Data Persistence & External Service Tier")
    add_body_paragraph(
        doc,
        "The data tier implements an innovative hybrid persistence pattern: core directory datasets (455 engineering colleges, 6,417 PU colleges, "
        "1,638 medical colleges, 1,218 KCET cutoffs, and 211 career routes) are hosted as pre-compiled, immutable static JSON files. "
        "This ensures instantaneous reads without database egress costs. Stateful student entities (user profiles, saved bookmarks, saved comparisons) "
        "and runtime metadata modifications are persisted in Neon Serverless PostgreSQL using Prisma ORM with PgBouncer connection pooling. "
        "AI generative requests are dispatched to Google Gemini 2.5 Flash / 1.5 Flash-8B via the Google Developer v1beta API."
    )

    add_heading_1(doc, "4.2 Data Flow Modeling (DFD)")
    add_body_paragraph(
        doc,
        "Data flow modeling illustrates how student queries, institutional records, and prediction parameters transform as they traverse "
        "the EduSelect system. The data flow architecture is modeled across Context Level (Level 0) and Decomposed Level (Level 1)."
    )

    add_heading_2(doc, "4.2.1 Data Flow Diagram Level 0 (Context Level Diagram)")
    add_body_paragraph(
        doc,
        "Figure 4.2 illustrates the Context Level DFD (Level 0), capturing the global boundary of the EduSelect platform and its interactions "
        "with external entities: Student / Aspirant, Parent / Guardian, Platform Administrator, and External Cloud Services (Gemini AI and Telegram)."
    )

    # Embed Figure 4.2
    fig_4_2_path = os.path.join(FIG_DIR, "Figure_4_2_DFD_Level_0.png")
    add_figure(doc, fig_4_2_path, "Figure 4.2: Data Flow Diagram Level 0 (Context Level Diagram)", width_inches=5.8)

    add_body_paragraph(
        doc,
        "As modeled in Figure 4.2, students submit academic profiles (PCM marks, KCET scores, reservation categories) and career queries, "
        "receiving predicted rank distributions, college chance probabilities, and structured educational roadmaps. Parents submit institutional "
        "verification requests (tuition fees, government vs. private seat quotas), receiving objective NIRF ratings and transparent fee estimates. "
        "Platform administrators submit college metadata overrides and manage student accounts, while external AI services ingest candidate catalogues "
        "and return structured counseling advice."
    )

    add_heading_2(doc, "4.2.2 Data Flow Diagram Level 1 (Decomposed Subsystems)")
    add_body_paragraph(
        doc,
        "Figure 4.3 details the Level 1 DFD, decomposing the central EduSelect process into seven discrete, interacting subsystems:"
    )

    # Embed Figure 4.3
    fig_4_3_path = os.path.join(FIG_DIR, "Figure_4_3_DFD_Level_1.png")
    add_figure(doc, fig_4_3_path, "Figure 4.3: Data Flow Diagram Level 1 (Decomposed Subsystems)", width_inches=6.0)

    add_bullet_point(
        doc,
        "Process 1.0 (User Auth & Session): Manages student registration, bcrypt encryption, NextAuth JWT token issuance, and session verification.",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Process 2.0 (College Directory & Fuzzy Search): Ingests search tokens, executes multi-field scoring across 455 engineering colleges, and merges dynamic overrides from Neon DB.",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Process 3.0 (KCET Composite Score Predictor): Computes the 50:50 composite score, determines historical rank brackets, applies reservation quota adjustments, and outputs categorized recommendations.",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Process 4.0 (Career Explorer & SSG Trajectories): Filters 108 pathways and 31 branches, delivering pre-rendered dynamic roadmaps.",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Process 5.0 (AI Counsellor & Candidate Grounding): Filters non-educational queries, injects verified candidate catalogues into Gemini AI, validates output IDs against the whitelist, and falls back to deterministic rule trees when necessary.",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Process 6.0 (College Comparison & Seat Matrix Engine): Renders side-by-side college matrices while enforcing strict domain isolation between engineering and medical seats.",
        bold_prefix="• "
    )
    add_bullet_point(
        doc,
        "Process 7.0 (Admin CMS & Metadata Overrides): Authorizes administrators to edit dynamic college properties, writing to the CollegeOverride table in Neon DB.",
        bold_prefix="• "
    )

    add_heading_1(doc, "4.3 Entity-Relationship Modeling (Prisma Schema)")
    add_body_paragraph(
        doc,
        "The relational data architecture of EduSelect is defined in prisma/schema.prisma and deployed onto Neon PostgreSQL. "
        "The schema defines eight models and two enumerations, as illustrated in Figure 4.4."
    )

    # Embed Figure 4.4
    fig_4_4_path = os.path.join(FIG_DIR, "Figure_4_4_ER_Diagram.png")
    add_figure(doc, fig_4_4_path, "Figure 4.4: Entity-Relationship Diagram Derived from Prisma Schema", width_inches=6.0)

    add_body_paragraph(
        doc,
        "The primary entities and their relational mappings are as follows:"
    )
    add_bullet_point(
        doc,
        "User: Represents student aspirants and administrators. Contains fields id (cuid PK), name, email (unique index), passwordHash, role (USER/ADMIN enum), createdAt, and lastLoginAt. Maintains 1-to-many relationships with SavedCollege, SavedComparison, and Review.",
        bold_prefix="1. "
    )
    add_bullet_point(
        doc,
        "College: Represents institutional profiles in the relational schema. Contains id (cuid PK), name, slug (unique index), city, state, type (CollegeType enum: GOVERNMENT, PRIVATE, DEEMED), establishedYear, fees, rating, and overview. Maintains 1-to-many relations with Course, Placement, and Review.",
        bold_prefix="2. "
    )
    add_bullet_point(
        doc,
        "CollegeOverride: A specialized serverless override entity containing id, collegeId (unique index), data (JSON blob storing overridden properties), and updatedAt. When administrators update college fees or rankings in the CMS, records are written here and merged dynamically with static data in collegeRepository.ts.",
        bold_prefix="3. "
    )
    add_bullet_point(
        doc,
        "SavedCollege: Tracks student bookmarks, containing id, userId (FK to User), collegeId, and createdAt. Enforces a compound unique constraint @@unique([userId, collegeId]) to prevent duplicate bookmarks.",
        bold_prefix="4. "
    )
    add_bullet_point(
        doc,
        "SavedComparison: Tracks multi-college comparison boards created by students, containing id, userId (FK to User), name, collegeIds (String array), and createdAt.",
        bold_prefix="5. "
    )
    add_bullet_point(
        doc,
        "Course & Placement: Represent branch courses (duration, fees, seats) and yearly campus recruitment statistics (avgPackage, highestPackage, placementPercentage, topRecruiters) linked to College via foreign keys.",
        bold_prefix="6. "
    )

    add_heading_1(doc, "4.4 System Use Case Modeling")
    add_body_paragraph(
        doc,
        "Figure 4.5 presents the UML Use Case Diagram for EduSelect, modeling interactions between the three primary actors "
        "(Student / Aspirant, Parent / Guardian, and Platform Administrator) and the core platform capabilities."
    )

    # Embed Figure 4.5
    fig_4_5_path = os.path.join(FIG_DIR, "Figure_4_5_Use_Case_Diagram.png")
    add_figure(doc, fig_4_5_path, "Figure 4.5: UML System Use Case Diagram across Primary Actors", width_inches=5.8)

    add_body_paragraph(
        doc,
        "Use Case Specifications: "
        "(1) Search & Filter Colleges: Students and parents filter institutes across 28 states by branch, fees, and NIRF rank; "
        "(2) Predict KCET Cutoff Chances: Candidates input PCM marks and CET scores to receive composite score calculations and High/Moderate/Dream zone probabilities; "
        "(3) Explore Career Roadmaps: Aspirants explore 211 pre-rendered SSG career roadmaps with salary bands and entrance exam syllabi; "
        "(4) Consult AI Counsellor: Students converse with the hallucination-guarded AI counselor for educational guidance; "
        "(5) Side-by-Side College Comparison: Users select up to 4 colleges to contrast placement and accreditation metrics; "
        "(6) Bookmark & Save: Authenticated users persist favorites to Neon PostgreSQL; and "
        "(7) Admin Override Management: Administrators edit college metadata via protected CMS routes."
    )

    add_heading_1(doc, "4.5 Page Flow and Navigation State Transitions")
    add_body_paragraph(
        doc,
        "Figure 4.6 details the complete page flow and state transition architecture across the 26 distinct page routes in the EduSelect application."
    )

    # Embed Figure 4.6
    fig_4_6_path = os.path.join(FIG_DIR, "Figure_4_6_Page_Flow_Diagram.png")
    add_figure(doc, fig_4_6_path, "Figure 4.6: Page Flow and Navigation State Transition Diagram", width_inches=6.0)

    add_body_paragraph(
        doc,
        "Navigation State Architecture: "
        "Users enter through the root landing page (/) which redirects to the Home Hub (/home). From the hub, users navigate seamlessly into "
        "four primary discovery clusters: (1) Technical Colleges (/colleges -> /colleges/[id] -> /compare); (2) State Counseling Hubs "
        "(/kcet-2026-predictor, /puc-colleges, /medical-allied-health); (3) Career Pathways (/careers -> /careers/[kind]/[id], /pathways); "
        "and (4) Personalized Guidance (/ai-counsellor, /saved). Protected routes under /admin/* enforce role-based redirects if unauthenticated."
    )

    doc.add_page_break()
