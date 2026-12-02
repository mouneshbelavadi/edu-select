import os
import sys
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION

# Import chapter modules
from report_content.front_matter import render_front_matter
from report_content.chapter1 import render_chapter_1
from report_content.chapter2 import render_chapter_2
from report_content.chapter3 import render_chapter_3
from report_content.chapter4 import render_chapter_4
from report_content.chapter5 import render_chapter_5
from report_content.chapter6 import render_chapter_6
from report_content.chapter7 import render_chapter_7
from report_content.chapter8 import render_chapter_8
from report_content.references_appendix import render_references_and_appendix

OUTPUT_DIR = os.path.abspath("docs/project_report")
DOCX_PATH = os.path.join(OUTPUT_DIR, "EduSelect_VTU_Final_Report.docx")
PDF_PATH = os.path.join(OUTPUT_DIR, "EduSelect_VTU_Final_Report.pdf")

def set_page_margins(section, left=1.5, right=1.0, top=1.0, bottom=1.0):
    section.left_margin = Inches(left)
    section.right_margin = Inches(right)
    section.top_margin = Inches(top)
    section.bottom_margin = Inches(bottom)
    section.page_width = Inches(8.27)  # A4 width
    section.page_height = Inches(11.69) # A4 height

def build_report():
    print("Initializing VTU Project Report Document...")
    doc = docx.Document()

    # Section 1: Front Matter (Margins: 1.5 left, 1.0 others)
    sec_front = doc.sections[0]
    set_page_margins(sec_front, left=1.5, right=1.0, top=1.0, bottom=1.0)

    # Configure Normal Style
    normal_style = doc.styles['Normal']
    normal_style.font.name = 'Times New Roman'
    normal_style.font.size = Pt(12)
    normal_style.font.color.rgb = RGBColor(45, 55, 72)
    normal_style.paragraph_format.line_spacing = 1.5

    print("Rendering Front Matter (Cover, Certificate, Declaration, Abstract, TOC)...")
    render_front_matter(doc)

    # Section 2: Main Chapters (Arabic page numbers starting at 1)
    sec_main = doc.add_section(WD_SECTION.NEW_PAGE)
    set_page_margins(sec_main, left=1.5, right=1.0, top=1.0, bottom=1.0)
    
    # Configure Header for Main Section
    header = sec_main.header
    p_head = header.paragraphs[0]
    p_head.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r_h = p_head.add_run("EduSelect: Higher Education Discovery & Career Guidance Ecosystem")
    r_h.font.name = 'Times New Roman'
    r_h.font.size = Pt(9)
    r_h.font.italic = True
    r_h.font.color.rgb = RGBColor(113, 128, 150)

    print("Rendering Chapter 1: Introduction...")
    render_chapter_1(doc)

    print("Rendering Chapter 2: Literature Survey...")
    render_chapter_2(doc)

    print("Rendering Chapter 3: System Requirements & Analysis...")
    render_chapter_3(doc)

    print("Rendering Chapter 4: System Design...")
    render_chapter_4(doc)

    print("Rendering Chapter 5: Methodology & Algorithms...")
    render_chapter_5(doc)

    print("Rendering Chapter 6: Implementation...")
    render_chapter_6(doc)

    print("Rendering Chapter 7: Testing & Results...")
    render_chapter_7(doc)

    print("Rendering Chapter 8: Conclusion, Limitations & Future Scope...")
    render_chapter_8(doc)

    print("Rendering References (IEEE) & Appendix...")
    render_references_and_appendix(doc)

    # Save DOCX
    print(f"Saving compiled DOCX report to: {DOCX_PATH}")
    doc.save(DOCX_PATH)
    print("DOCX successfully generated!")

def convert_to_pdf():
    print(f"Converting DOCX to PDF using Word COM automation...")
    try:
        import win32com.client
        word = win32com.client.Dispatch("Word.Application")
        word.Visible = False
        doc = word.Documents.Open(DOCX_PATH)
        
        # Update dynamic fields (TOC, page counts)
        try:
            doc.Fields.Update()
            for toc in doc.TablesOfContents:
                toc.Update()
        except Exception as e:
            print(f"Note on field update: {e}")

        doc.SaveAs(PDF_PATH, FileFormat=17) # 17 = wdFormatPDF
        doc.Close()
        word.Quit()
        print(f"PDF successfully generated at: {PDF_PATH}")
        return True
    except Exception as err:
        print(f"Word COM conversion encountered: {err}")
        return False

if __name__ == '__main__':
    build_report()
    pdf_ok = convert_to_pdf()
    if pdf_ok:
        print("\n=======================================================")
        print("SUCCESS: BOTH DOCX AND PDF GENERATED SUCCESSFULLY!")
        print(f"DOCX: {DOCX_PATH}")
        print(f"PDF:  {PDF_PATH}")
        print("=======================================================\n")
    else:
        print("\nDOCX generated. PDF conversion can be run on Word.")
