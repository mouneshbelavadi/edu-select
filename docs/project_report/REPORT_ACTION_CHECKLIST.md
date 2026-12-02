# 📋 EduSelect VTU Project Report — Action Checklist & Evaluation Notes

**Project Title:** EduSelect: Pan-India Higher Education Discovery & Algorithmic Career Guidance Ecosystem  
**Target Submission:** Visvesvaraya Technological University (VTU) Final Year B.E. Project Submission (Academic Year 2026-27)  
**Department:** Artificial Intelligence & Machine Learning, The Oxford College of Engineering, Bengaluru  
**Generated Files:**
- Editable Word Document: [EduSelect_VTU_Final_Report.docx](file:///c:/Users/moune/OneDrive/Desktop/edu-select/docs/project_report/EduSelect_VTU_Final_Report.docx) (~2.04 MB)
- Submission-Grade PDF: [EduSelect_VTU_Final_Report.pdf](file:///c:/Users/moune/OneDrive/Desktop/edu-select/docs/project_report/EduSelect_VTU_Final_Report.pdf) (68 Pages, ~5.59 MB)

---

## 1. Screenshots to Capture (Figure Placeholders in Chapter 7)

The report includes designated, professionally formatted placeholder boxes with instructions for embedding live browser screenshots for your final submission binder. To capture these, start your local server (`npm run dev`) at `http://localhost:3000` and take clean 1080p desktop captures:

| Figure No. | Page Title & URL | Recommended Viewport & Elements to Highlight |
| :--- | :--- | :--- |
| **Figure 7.1** | **Home Landing Hub**<br>`http://localhost:3000/home` | Full desktop view showing hero headline (*"Discover 455 Colleges, KCET Cutoffs & 108 Career Pathways"*), the live global search bar, and the 4 quick action cards (*Colleges, KCET Predictor, PUC Directory, Medical Seats*). |
| **Figure 7.2** | **Engineering Colleges Directory**<br>`http://localhost:3000/colleges` | Filter view with State dropdown set to *"Karnataka"* and Sort set to *"NIRF 2025 Rank"*. Ensure college cards for RVCE, BMSCE, or MSRIT are visible showing the verified NIRF rank, fees, and *"Est."* badges. |
| **Figure 7.3** | **KCET 2026 Predictor**<br>`http://localhost:3000/kcet-2026-predictor` | Interactive calculator view with sample marks entered (e.g., KCET: 155/180, Board: 285/300, Category: GM). Capture the resulting 50:50 composite score card (*~89.86*) and the categorized *"High Chance"* college recommendation cards. |
| **Figure 7.4** | **Pre-University Colleges Directory**<br>`http://localhost:3000/puc-colleges` | Directory view with District filter selected as *"Bengaluru South"* and Stream selected as *"Science"*. Show the resulting list of DPUE PU colleges with management tags (*Government / Aided / Unaided*). |
| **Figure 7.5** | **Karnataka Medical & Allied Health Seats**<br>`http://localhost:3000/medical-allied-health` | Directory view showing the 11 discipline selector tabs (*Medical, Dental, Pharmacy, Nursing, Physiotherapy, AYUSH*), approved KEA annual intake numbers, and the isolated medical compare dock. |
| **Figure 7.6** | **AI Career & College Counsellor**<br>`http://localhost:3000/ai-counsellor` | Interactive chat view displaying a conversation on *"Can I become a doctor with PCM?"*, showing the National Medical Commission (NMC) regulatory refusal and the clickable internal pathway citations. |
| **Figure 7.7** | **4-Way Side-by-Side Comparison Matrix**<br>`http://localhost:3000/compare` | Multi-college comparison matrix contrasting four top Karnataka engineering colleges (*RV College of Engineering, BMS College of Engineering, MSRIT, and PES University*) evaluating NIRF ranks, tuition fees, and median placement packages. |

---

## 2. Placeholders to Fill (Before Final Printing)

The report utilizes standard VTU bracketed placeholders `[Placeholder]` so you can easily customize institutional and guide names before the final hardbound submission:

| Location in Report | Placeholder in Document | Required Real-World Value |
| :--- | :--- | :--- |
| **Cover Page & Declaration** | `[USN]` | Enter your University Seat Number (e.g., `1OX23AI...`). |
| **Cover Page & Certificate** | `[Guide Name]` | Enter your faculty project guide's full name (e.g., `Dr. / Prof. ...`). |
| **Cover Page & Certificate** | `[Designation]` | Enter your faculty guide's official designation (e.g., `Assistant Professor / Associate Professor`). |
| **Certificate Page** | `[HOD Name]` | Enter the Head of Department's name (Professor & HOD, Dept. of AI & ML). |
| **Certificate Page** | `[Principal Name]` | Enter the Principal's full name, The Oxford College of Engineering. |
| **Certificate Page** | `[Internal Examiner Name]` | To be filled on the day of the viva examination by your department. |
| **Certificate Page** | `[External Examiner Name]` | To be filled on the day of the viva examination by the external VTU examiner. |
| **Cover Page Header** | `[ VTU INSTITUTIONAL EMBLEM ]` | Paste the official Visvesvaraya Technological University circular crest image. |

---

## 3. Facts I Could Not Verify (Audit Transparency)

In adherence to strict academic honesty, the following three facts could not be verified directly from the code or local environment, with their rationale and mitigation:

1. **Exact 2026 Live Counseling Cutoffs:**  
   * *Status:* Unverifiable in advance.  
   * *Reason:* KEA conducts counseling dynamically in July–September 2026 based on the actual 2026 cohort distribution.  
   * *Mitigation in Report:* Explicitly documented as a calibrated predictive model based on verified 2024–2025/2026 historical KEA closing matrices (`kcet2026Cutoffs.json`) and 50:50 composite normalization rules.
2. **Real-World Live Placement Percentage Audits:**  
   * *Status:* Unverifiable via direct third-party institutional audits.  
   * *Reason:* College campus placement claims fluctuate across institutional NIRF submissions, mandatory AICTE disclosures, and marketing press releases.  
   * *Mitigation in Report:* Labeled transparently as institutional estimates with `feesIsEstimate` badges; colleges with unverified ratings are cleanly stored as `null` and rendered as *"Unranked"*.
3. **Third-Party Telegram Server Uptime & Latencies:**  
   * *Status:* External dependency.  
   * *Reason:* Network latency and message delivery rates of the Telegram Bot depend on Telegram's cloud servers (`api.telegram.org`) and webhooks.  
   * *Mitigation in Report:* The report documents the offline fallback architecture (`scripts/run-telegram-bot.mjs`) and dual webhook/polling configurations.
