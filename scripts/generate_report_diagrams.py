import os
import matplotlib.pyplot as plt
import matplotlib.patches as patches

OUTPUT_DIR = os.path.abspath("docs/project_report/figures")
os.makedirs(OUTPUT_DIR, exist_ok=True)

# Common styling
plt.rcParams['font.sans-serif'] = 'DejaVu Sans'
plt.rcParams['font.family'] = 'sans-serif'

def save_fig(fig, filename):
    filepath = os.path.join(OUTPUT_DIR, filename)
    fig.savefig(filepath, dpi=300, bbox_inches='tight', facecolor='white')
    plt.close(fig)
    print(f"Generated: {filename}")

# ==========================================
# 1. System Architecture (Figure 4.1)
# ==========================================
def draw_architecture():
    fig, ax = plt.subplots(figsize=(11, 7.5))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    # Background containers
    ax.add_patch(patches.FancyBboxPatch((3, 68), 94, 28, boxstyle="round,pad=0.5", fc="#F0F4F8", ec="#2B6CB0", lw=1.5))
    ax.text(6, 92, "CLIENT PRESENTATION TIER (Responsive Web & Mobile Messaging)", fontsize=11, fontweight='bold', color="#1A365D")

    # Client boxes
    c_boxes = [
        ("Next.js Client Components (React 18)\nZustand UI Stores • SWR • Tailwind", (6, 71), 26, 17),
        ("Student / Parent Workstation\nDesktop & Mobile Browsers (HTTPS)", (37, 71), 26, 17),
        ("Telegram Messenger Client\nInteractive Chat Bot & Webhooks", (68, 71), 26, 17)
    ]
    for text, (x, y), w, h in c_boxes:
        ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.5", fc="#FFFFFF", ec="#4A5568", lw=1))
        ax.text(x + w/2, y + h/2, text, ha='center', va='center', fontsize=9, color="#2D3748")

    # Arrows 1
    ax.annotate('', xy=(50, 64), xytext=(50, 68), arrowprops=dict(arrowstyle="<->", color="#2B6CB0", lw=2))

    # Application Tier
    ax.add_patch(patches.FancyBboxPatch((3, 33), 94, 31, boxstyle="round,pad=0.5", fc="#EBF8FF", ec="#3182CE", lw=1.5))
    ax.text(6, 60, "APPLICATION LOGIC & SERVERLESS TIER (Next.js 14 App Router on Netlify)", fontsize=11, fontweight='bold', color="#2B6CB0")

    app_boxes = [
        ("API & Gateway Routes\n• NextAuth.js JWT Auth\n• Sliding-Window Rate Limit\n• Zod Schema Validation", (6, 36), 26, 21),
        ("Core Business Engines\n• KEA 50:50 KCET Predictor\n• Multi-College Compare\n• Fuzzy Search Engine", (37, 36), 26, 21),
        ("AI Orchestration Engine\n• Candidate Injection\n• Whitelist Filter\n• Deterministic Rule Fallback", (68, 36), 26, 21)
    ]
    for text, (x, y), w, h in app_boxes:
        ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.5", fc="#FFFFFF", ec="#2B6CB0", lw=1))
        ax.text(x + w/2, y + h/2, text, ha='center', va='center', fontsize=8.5, color="#1A202C")

    # Arrows 2
    ax.annotate('', xy=(50, 29), xytext=(50, 33), arrowprops=dict(arrowstyle="<->", color="#2B6CB0", lw=2))

    # Data Tier
    ax.add_patch(patches.FancyBboxPatch((3, 2), 94, 27, boxstyle="round,pad=0.5", fc="#F7FAFC", ec="#4A5568", lw=1.5))
    ax.text(6, 25, "DATA PERSISTENCE & EXTERNAL SERVICE TIER", fontsize=11, fontweight='bold', color="#2D3748")

    data_boxes = [
        ("Static High-Performance JSON\n• 455 Engineering Colleges\n• 6,417 Karnataka PUC Colleges\n• 1,638 Medical & Allied Seats\n• 1,218 KCET Cutoff Records", (6, 5), 26, 17),
        ("Neon Serverless PostgreSQL\n(Prisma ORM with PgBouncer Pooling)\n• User Accounts (Bcrypt)\n• Saved Colleges & Comparisons\n• Dynamic CollegeOverrides", (37, 5), 26, 17),
        ("Google Gemini AI Studio\n• Google Developer API v1beta\n• gemini-2.5-flash / 1.5-flash-8b\n• Server-Only Key Isolation", (68, 5), 26, 17)
    ]
    for text, (x, y), w, h in data_boxes:
        ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.5", fc="#FFFFFF", ec="#718096", lw=1))
        ax.text(x + w/2, y + h/2, text, ha='center', va='center', fontsize=8, color="#1A202C")

    save_fig(fig, "Figure_4_1_System_Architecture.png")

# ==========================================
# 2. DFD Level 0 (Figure 4.2)
# ==========================================
def draw_dfd_0():
    fig, ax = plt.subplots(figsize=(10, 6))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    # Central Process
    circle = patches.Circle((50, 50), 16, fc="#EBF8FF", ec="#2B6CB0", lw=2)
    ax.add_patch(circle)
    ax.text(50, 52, "0.0\nEduSelect\nPlatform", ha='center', va='center', fontsize=12, fontweight='bold', color="#1A365D")

    # External Entities
    entities = [
        ("Student / Aspirant", (12, 50), 18, 12),
        ("Parent / Guardian", (50, 85), 20, 10),
        ("Platform Administrator", (88, 50), 20, 12),
        ("External Services\n(Gemini AI / Telegram)", (50, 15), 22, 12)
    ]
    for text, (x, y), w, h in entities:
        ax.add_patch(patches.Rectangle((x - w/2, y - h/2), w, h, fc="#F7FAFC", ec="#4A5568", lw=1.5))
        ax.text(x, y, text, ha='center', va='center', fontsize=9, fontweight='bold', color="#2D3748")

    # Flows
    # Student <-> Central
    ax.annotate("Preferences, Scores, Queries", xy=(35, 52), xytext=(22, 52), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.2), fontsize=7.5, va='bottom', ha='center')
    ax.annotate("Recommendations, Cutoffs, Roadmaps", xy=(22, 47), xytext=(35, 47), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.2), fontsize=7.5, va='top', ha='center')

    # Parent -> Central
    ax.annotate("Verification Queries (Fees, NIRF)", xy=(48, 67), xytext=(48, 79), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.2), fontsize=7.5, ha='right', va='center')
    ax.annotate("Objective Transparency Insights", xy=(52, 79), xytext=(52, 67), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.2), fontsize=7.5, ha='left', va='center')

    # Admin <-> Central
    ax.annotate("College Overrides, User Mgmt", xy=(67, 52), xytext=(77, 52), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.2), fontsize=7.5, va='bottom', ha='center')
    ax.annotate("Audit Logs, System Status", xy=(77, 47), xytext=(67, 47), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.2), fontsize=7.5, va='top', ha='center')

    # External <-> Central
    ax.annotate("Catalogue Prompt / Webhook Update", xy=(48, 22), xytext=(48, 33), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.2), fontsize=7.5, ha='right', va='center')
    ax.annotate("Structured JSON Reply / Bot Outbox", xy=(52, 33), xytext=(52, 22), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.2), fontsize=7.5, ha='left', va='center')

    save_fig(fig, "Figure_4_2_DFD_Level_0.png")

# ==========================================
# 3. DFD Level 1 (Figure 4.3)
# ==========================================
def draw_dfd_1():
    fig, ax = plt.subplots(figsize=(11, 8))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    # Sub-processes
    procs = [
        ("1.0\nUser Auth & Session", (20, 80)),
        ("2.0\nCollege Directory &\nFuzzy Search", (50, 80)),
        ("3.0\nKCET Composite\nScore Predictor", (80, 80)),
        ("4.0\nCareer Explorer &\nSSG Trajectories", (20, 45)),
        ("5.0\nAI Counsellor &\nCatalogue Grounding", (50, 45)),
        ("6.0\nCollege Comparison\n& Seat Matrix Engine", (80, 45)),
        ("7.0\nAdmin CMS &\nMetadata Overrides", (50, 15))
    ]
    for text, (x, y) in procs:
        circle = patches.Circle((x, y), 8, fc="#EBF8FF", ec="#3182CE", lw=1.5)
        ax.add_patch(circle)
        ax.text(x, y, text, ha='center', va='center', fontsize=7.5, fontweight='bold', color="#1A365D")

    # Data Stores
    stores = [
        ("D1: Static Datasets (Colleges, Cutoffs, Careers, PUC, Medical)", (50, 64)),
        ("D2: Neon PostgreSQL DB (Users, Saved, Comparisons, Overrides)", (50, 30))
    ]
    for text, (x, y) in stores:
        ax.plot([x - 30, x + 30], [y + 2, y + 2], color="#4A5568", lw=1.5)
        ax.plot([x - 30, x + 30], [y - 2, y - 2], color="#4A5568", lw=1.5)
        ax.text(x, y, text, ha='center', va='center', fontsize=8, fontweight='bold', color="#2D3748")

    # Connectors
    ax.annotate('', xy=(30, 80), xytext=(40, 80), arrowprops=dict(arrowstyle="<->", color="#718096", lw=1))
    ax.annotate('', xy=(60, 80), xytext=(70, 80), arrowprops=dict(arrowstyle="<->", color="#718096", lw=1))
    ax.annotate('', xy=(50, 71), xytext=(50, 67), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.2))
    ax.annotate('', xy=(50, 54), xytext=(50, 61), arrowprops=dict(arrowstyle="<-", color="#2B6CB0", lw=1.2))
    ax.annotate('', xy=(50, 38), xytext=(50, 33), arrowprops=dict(arrowstyle="<->", color="#2B6CB0", lw=1.2))
    ax.annotate('', xy=(50, 24), xytext=(50, 28), arrowprops=dict(arrowstyle="<->", color="#2B6CB0", lw=1.2))
    ax.annotate('', xy=(28, 45), xytext=(41, 45), arrowprops=dict(arrowstyle="<->", color="#718096", lw=1))
    ax.annotate('', xy=(59, 45), xytext=(71, 45), arrowprops=dict(arrowstyle="<->", color="#718096", lw=1))

    save_fig(fig, "Figure_4_3_DFD_Level_1.png")

# ==========================================
# 4. Entity-Relationship Diagram (Figure 4.4)
# ==========================================
def draw_er_diagram():
    fig, ax = plt.subplots(figsize=(11, 8.5))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    entities = [
        ("User", (15, 80), 22, 22, [
            "+ id: String [PK]",
            "+ name: String",
            "+ email: String [UQ]",
            "+ passwordHash: String",
            "+ role: Role [USER/ADMIN]",
            "+ createdAt: DateTime"
        ]),
        ("College", (50, 80), 24, 24, [
            "+ id: String [PK]",
            "+ name: String",
            "+ slug: String [UQ]",
            "+ city: String",
            "+ state: String",
            "+ type: CollegeType",
            "+ fees: Int",
            "+ rating: Float"
        ]),
        ("CollegeOverride", (85, 80), 22, 18, [
            "+ id: String [PK]",
            "+ collegeId: String [UQ]",
            "+ data: Json",
            "+ updatedAt: DateTime"
        ]),
        ("SavedCollege", (15, 45), 22, 18, [
            "+ id: String [PK]",
            "+ userId: String [FK]",
            "+ collegeId: String",
            "+ createdAt: DateTime"
        ]),
        ("Course", (50, 45), 22, 18, [
            "+ id: String [PK]",
            "+ collegeId: String [FK]",
            "+ name: String",
            "+ duration: String",
            "+ fees: Int"
        ]),
        ("Placement", (85, 45), 22, 20, [
            "+ id: String [PK]",
            "+ collegeId: String [FK]",
            "+ year: Int",
            "+ avgPackage: Float",
            "+ highestPackage: Float"
        ]),
        ("SavedComparison", (15, 12), 22, 18, [
            "+ id: String [PK]",
            "+ userId: String [FK]",
            "+ name: String",
            "+ collegeIds: String[]",
            "+ createdAt: DateTime"
        ]),
        ("Review", (50, 12), 22, 18, [
            "+ id: String [PK]",
            "+ collegeId: String [FK]",
            "+ userId: String [FK]",
            "+ rating: Int",
            "+ comment: Text"
        ])
    ]

    for title, (x, y), w, h, fields in entities:
        ax.add_patch(patches.Rectangle((x - w/2, y - h/2), w, h, fc="#F7FAFC", ec="#2B6CB0", lw=1.5))
        ax.add_patch(patches.Rectangle((x - w/2, y + h/2 - 5), w, 5, fc="#2B6CB0", ec="#2B6CB0", lw=1))
        ax.text(x, y + h/2 - 2.5, title, ha='center', va='center', fontsize=9, fontweight='bold', color="#FFFFFF")
        y_text = y + h/2 - 7.5
        for f in fields:
            ax.text(x - w/2 + 1, y_text, f, ha='left', va='center', fontsize=7, color="#2D3748")
            y_text -= 2.6

    # Relationships
    ax.annotate("1..* (Bookmarks)", xy=(15, 55), xytext=(15, 68), arrowprops=dict(arrowstyle="<-", color="#4A5568", lw=1.2), fontsize=7, ha='right')
    ax.annotate("1..* (Saved Boards)", xy=(15, 22), xytext=(15, 35), arrowprops=dict(arrowstyle="<-", color="#4A5568", lw=1.2), fontsize=7, ha='right')
    ax.annotate("1..* (Reviews)", xy=(38, 20), xytext=(27, 70), arrowprops=dict(arrowstyle="->", color="#4A5568", lw=1.2, connectionstyle="arc3,rad=-0.2"), fontsize=7)
    ax.annotate("1..* (Courses)", xy=(50, 55), xytext=(50, 67), arrowprops=dict(arrowstyle="<-", color="#4A5568", lw=1.2), fontsize=7, ha='right')
    ax.annotate("1..* (Placements)", xy=(73, 50), xytext=(63, 70), arrowprops=dict(arrowstyle="->", color="#4A5568", lw=1.2), fontsize=7)
    ax.annotate("1..1 (Overrides)", xy=(73, 80), xytext=(63, 80), arrowprops=dict(arrowstyle="<->", color="#4A5568", lw=1.2), fontsize=7)

    save_fig(fig, "Figure_4_4_ER_Diagram.png")

# ==========================================
# 5. Use Case Diagram (Figure 4.5)
# ==========================================
def draw_use_case():
    fig, ax = plt.subplots(figsize=(10, 7.5))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    # Boundary
    ax.add_patch(patches.Rectangle((28, 5), 52, 90, fc="#FAFAFA", ec="#2B6CB0", lw=1.5, ls="--"))
    ax.text(54, 91, "EduSelect System Boundary", ha='center', va='center', fontsize=11, fontweight='bold', color="#1A365D")

    # Actors
    actors = [
        ("Student / Aspirant\n(Primary Actor)", (12, 65)),
        ("Parent / Guardian", (12, 25)),
        ("Platform Administrator", (90, 50))
    ]
    for text, (x, y) in actors:
        ax.plot(x, y + 4, 'o', ms=12, mfc="#E2E8F0", mec="#2D3748", mew=1.5)
        ax.plot([x, x], [y - 4, y + 4], color="#2D3748", lw=1.5)
        ax.plot([x - 4, x + 4], [y, y], color="#2D3748", lw=1.5)
        ax.plot([x, x - 3], [y - 4, y - 9], color="#2D3748", lw=1.5)
        ax.plot([x, x + 3], [y - 4, y - 9], color="#2D3748", lw=1.5)
        ax.text(x, y - 13, text, ha='center', va='top', fontsize=8, fontweight='bold', color="#1A202C")

    # Use Cases
    use_cases = [
        ("Search & Filter Colleges (455 Engg, 6417 PUC, 1638 Med)", (54, 82)),
        ("Predict KCET 2026 Rank & College Chances (50:50)", (54, 69)),
        ("Explore Career Pathways & SSG Roadmaps (211 Items)", (54, 56)),
        ("Consult Hallucination-Guarded AI Counsellor", (54, 43)),
        ("Multi-College Side-by-Side Comparison Matrix", (54, 30)),
        ("Bookmark Colleges & Save Custom Comparisons", (54, 17)),
        ("Manage College Overrides & Audit System Users", (54, 8))
    ]
    for text, (x, y) in use_cases:
        ellipse = patches.Ellipse((x, y), 38, 7.5, fc="#FFFFFF", ec="#3182CE", lw=1.2)
        ax.add_patch(ellipse)
        ax.text(x, y, text, ha='center', va='center', fontsize=7.5, color="#1A202C")

    # Lines from Student
    for idx in range(6):
        ax.plot([17, 35], [58, use_cases[idx][1][1]], color="#718096", lw=1)

    # Lines from Parent
    for idx in [0, 1, 4]:
        ax.plot([17, 35], [25, use_cases[idx][1][1]], color="#718096", lw=1)

    # Lines from Admin
    ax.plot([85, 73], [50, use_cases[6][1][1]], color="#718096", lw=1)

    save_fig(fig, "Figure_4_5_Use_Case_Diagram.png")

# ==========================================
# 6. Page Flow Diagram (Figure 4.6)
# ==========================================
def draw_page_flow():
    fig, ax = plt.subplots(figsize=(11, 7.5))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    pages = [
        ("Landing / Root (/)", (12, 85), 20, 10),
        ("Home Hub (/home)", (12, 60), 20, 10),
        ("Colleges Directory (/colleges)", (45, 85), 22, 10),
        ("College Detail (/colleges/[id])", (80, 85), 22, 10),
        ("Compare Matrix (/compare)", (45, 65), 22, 10),
        ("KCET Predictor (/kcet-2026-predictor)", (80, 65), 24, 10),
        ("Career Explorer (/careers)", (45, 45), 22, 10),
        ("Dynamic Roadmap (/careers/[kind]/[id])", (80, 45), 24, 10),
        ("PUC Colleges (/puc-colleges)", (45, 25), 22, 10),
        ("Medical Seats (/medical-allied-health)", (80, 25), 24, 10),
        ("AI Counsellor (/ai-counsellor)", (12, 35), 20, 10),
        ("Saved Boards (/saved)", (12, 15), 20, 10),
        ("Admin CMS Portal (/admin/*)", (45, 7), 22, 10)
    ]

    for title, (x, y), w, h in pages:
        ax.add_patch(patches.FancyBboxPatch((x - w/2, y - h/2), w, h, boxstyle="round,pad=0.3", fc="#EBF8FF", ec="#2B6CB0", lw=1.2))
        ax.text(x, y, title, ha='center', va='center', fontsize=7.5, fontweight='bold', color="#1A365D")

    # Connectors
    ax.annotate('', xy=(12, 66), xytext=(12, 79), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.2))
    ax.annotate('', xy=(33, 85), xytext=(23, 63), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.2))
    ax.annotate('', xy=(68, 85), xytext=(57, 85), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.2))
    ax.annotate('', xy=(33, 65), xytext=(23, 60), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.2))
    ax.annotate('', xy=(67, 65), xytext=(57, 65), arrowprops=dict(arrowstyle="<->", color="#2B6CB0", lw=1.2))
    ax.annotate('', xy=(33, 45), xytext=(23, 57), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.2))
    ax.annotate('', xy=(67, 45), xytext=(57, 45), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.2))
    ax.annotate('', xy=(12, 41), xytext=(12, 54), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.2))
    ax.annotate('', xy=(12, 21), xytext=(12, 29), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.2))
    ax.annotate('', xy=(33, 25), xytext=(23, 35), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.2))
    ax.annotate('', xy=(67, 25), xytext=(57, 25), arrowprops=dict(arrowstyle="<->", color="#2B6CB0", lw=1.2))

    save_fig(fig, "Figure_4_6_Page_Flow_Diagram.png")

# ==========================================
# 7. KCET Flowchart (Figure 5.1)
# ==========================================
def draw_kcet_flowchart():
    fig, ax = plt.subplots(figsize=(10, 8.5))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    steps = [
        ("Input Student PCM Marks\n• KCET: Physics, Chem, Maths (180)\n• Board: Physics, Chem, Maths (300)\n• Category (GM..ST) & Quota", (50, 92), 48, 11),
        ("Calculate KEA Percentages\n• KCET % = (Total KCET / 180) * 100\n• Board % = (Total Board / 300) * 100", (50, 77), 44, 9),
        ("Compute 50:50 Composite Score\nComposite = (KCET % * 0.5) + (Board % * 0.5)\nRange: 0.00 to 100.00", (50, 63), 48, 10),
        ("Determine Rank Bracket (11 Bands)\nInterpolate Median Rank between\nRankMin and RankMax based on Score", (50, 48), 46, 10),
        ("Horizontal Quota Correction\nRural (15%) / Kannada (5%)\nEffectiveCutoff = RawCutoff * 1.08", (50, 33), 44, 10),
        ("Chance Classification across 1,218 Cutoffs\n• High Chance: MedianRank <= 0.85 * Cutoff (Green)\n• Moderate: MedianRank <= 1.12 * Cutoff (Amber)\n• Dream: MedianRank <= 1.35 * Cutoff (Purple)", (50, 16), 56, 13)
    ]

    for text, (x, y), w, h in steps:
        ax.add_patch(patches.FancyBboxPatch((x - w/2, y - h/2), w, h, boxstyle="round,pad=0.4", fc="#EBF8FF", ec="#2B6CB0", lw=1.3))
        ax.text(x, y, text, ha='center', va='center', fontsize=8, fontweight='bold', color="#1A365D")

    # Arrows
    for idx in range(len(steps) - 1):
        y_from = steps[idx][1][1] - steps[idx][3]/2
        y_to = steps[idx+1][1][1] + steps[idx+1][3]/2
        ax.annotate('', xy=(50, y_to), xytext=(50, y_from), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.5))

    save_fig(fig, "Figure_5_1_KCET_Prediction_Flowchart.png")

# ==========================================
# 8. AI Counsellor Pipeline (Figure 5.2)
# ==========================================
def draw_ai_pipeline():
    fig, ax = plt.subplots(figsize=(11, 7.5))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    stages = [
        ("Student Query Ingestion\nRate limit check (20/40 req)\nSession JWT verification", (15, 78), 24, 14),
        ("Scope Guardrail Filter\nRegex check for coding/trivia\nEnforce higher-ed domain only", (50, 78), 26, 14),
        ("Refusal Response\nEmit standard\nSCOPE_RESTRICTION_REPLY", (85, 78), 22, 14),
        ("Candidate Catalogue Retrieval\nRetrieve matching Pathways,\nBranches, Exams, & Colleges", (15, 38), 24, 14),
        ("Google Gemini AI API\n(v1beta with System Prompts)\nCandidate Context Injected", (50, 38), 26, 14),
        ("Deterministic Rule Engine\n(12 curated fallback trees:\nNMC, 10th, CA, RVCE vs BMS)", (50, 8), 26, 14),
        ("Whitelist ID Verification\nEnsure returned item IDs\nexist in candidate catalogue", (85, 38), 24, 14),
        ("Verified JSON / Markdown Delivery\nClickable links, verified salaries\nZero hallucinated fees/cutoffs", (85, 8), 24, 14)
    ]

    for text, (x, y), w, h in stages:
        color = "#FED7D7" if "Refusal" in text else "#FEFCBF" if "Rule Engine" in text else "#EBF8FF"
        ec_col = "#E53E3E" if "Refusal" in text else "#D69E2E" if "Rule Engine" in text else "#2B6CB0"
        ax.add_patch(patches.FancyBboxPatch((x - w/2, y - h/2), w, h, boxstyle="round,pad=0.4", fc=color, ec=ec_col, lw=1.3))
        ax.text(x, y, text, ha='center', va='center', fontsize=7.5, fontweight='bold', color="#1A202C")

    # Connectors
    ax.annotate('', xy=(36, 78), xytext=(28, 78), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.3))
    ax.annotate('Non-Educational\n(Code/Trivia)', xy=(73, 78), xytext=(64, 78), arrowprops=dict(arrowstyle="->", color="#E53E3E", lw=1.3), fontsize=7, ha='center', va='bottom', color="#C53030")
    ax.annotate('Educational Query', xy=(15, 46), xytext=(15, 70), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.3), fontsize=7, ha='right', va='center')
    ax.annotate('', xy=(36, 38), xytext=(28, 38), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.3))
    ax.annotate('No API Key / Timeout', xy=(50, 16), xytext=(50, 30), arrowprops=dict(arrowstyle="->", color="#D69E2E", lw=1.3), fontsize=7, ha='right', va='center', color="#B7791F")
    ax.annotate('Model Output', xy=(72, 38), xytext=(64, 38), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.3), fontsize=7, ha='center', va='bottom')
    ax.annotate('Failed Whitelist (<2 items)', xy=(64, 12), xytext=(80, 30), arrowprops=dict(arrowstyle="->", color="#D69E2E", lw=1.3), fontsize=7, color="#B7791F")
    ax.annotate('Passed Whitelist', xy=(85, 16), xytext=(85, 30), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.3), fontsize=7, ha='left', va='center')
    ax.annotate('', xy=(72, 8), xytext=(64, 8), arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.3))

    save_fig(fig, "Figure_5_2_AI_Counsellor_Pipeline.png")

if __name__ == '__main__':
    print("Generating report figures...")
    draw_architecture()
    draw_dfd_0()
    draw_dfd_1()
    draw_er_diagram()
    draw_use_case()
    draw_page_flow()
    draw_kcet_flowchart()
    draw_ai_pipeline()
    print("All 8 figures successfully generated in docs/project_report/figures!")
