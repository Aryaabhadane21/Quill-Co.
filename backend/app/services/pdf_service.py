from pathlib import Path
from typing import Dict
import re

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    HRFlowable,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from app.config import PDF_STORAGE_DIR
from app.utils.text_utils import extract_report_body, parse_markdown_sections

FOREST_GREEN = colors.HexColor("#344A3D")
CHARCOAL = colors.HexColor("#292D29")
MUTED_TEXT = colors.HexColor("#77756D")
ANTIQUE_GOLD = colors.HexColor("#B49A68")
SOFT_CREAM = colors.HexColor("#EFEAE0")
SOFT_BEIGE = colors.HexColor("#DED8CC")
WARM_WHITE = colors.HexColor("#FFFDF8")


def _clean_md_inline(text: str) -> str:
    text = text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    text = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", text)
    text = re.sub(r"\*(.+?)\*", r"<i>\1</i>", text)
    return text


def _draw_page_chrome(canvas, doc):
    canvas.saveState()
    page_num = canvas.getPageNumber()
    width, height = A4

    # Subtle top rule
    canvas.setStrokeColor(SOFT_BEIGE)
    canvas.setLineWidth(0.75)
    canvas.line(20 * mm, height - 16 * mm, width - 20 * mm, height - 16 * mm)

    canvas.setFont("Times-Roman", 9)
    canvas.setFillColor(MUTED_TEXT)
    canvas.drawString(20 * mm, height - 13 * mm, "QUILL & CO.  |  Thoughtfully documented. Professionally presented.")

    # Footer with page number
    canvas.line(20 * mm, 16 * mm, width - 20 * mm, 16 * mm)
    canvas.setFont("Helvetica", 8)
    canvas.drawString(20 * mm, 11 * mm, "Generated for institutional review — verify facts prior to official publication.")
    canvas.drawRightString(width - 20 * mm, 11 * mm, f"Page {page_num}")
    canvas.restoreState()


def generate_report_pdf(
    report_id: int,
    report_title: str,
    event_dict: dict,
    generated_content: str,
    verification_status: str,
) -> Path:
    pdf_path = PDF_STORAGE_DIR / f"quill_report_{report_id}.pdf"

    doc = SimpleDocTemplate(
        str(pdf_path),
        pagesize=A4,
        leftMargin=20 * mm,
        rightMargin=20 * mm,
        topMargin=24 * mm,
        bottomMargin=22 * mm,
        title=report_title,
        author="Quill & Co.",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "QuillTitle",
        parent=styles["Title"],
        fontName="Times-Bold",
        fontSize=20,
        leading=25,
        textColor=FOREST_GREEN,
        alignment=0,
        spaceAfter=6,
    )
    subtitle_style = ParagraphStyle(
        "QuillSubtitle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=13,
        textColor=MUTED_TEXT,
        spaceAfter=12,
    )
    h2_style = ParagraphStyle(
        "QuillH2",
        parent=styles["Heading2"],
        fontName="Times-Bold",
        fontSize=13,
        leading=17,
        textColor=FOREST_GREEN,
        spaceBefore=14,
        spaceAfter=5,
    )
    body_style = ParagraphStyle(
        "QuillBody",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=10,
        leading=15,
        textColor=CHARCOAL,
        spaceAfter=5,
    )
    bullet_style = ParagraphStyle(
        "QuillBullet",
        parent=body_style,
        leftIndent=14,
        firstLineIndent=-8,
        spaceAfter=4,
    )

    story = []
    story.append(Paragraph(_clean_md_inline(report_title), title_style))
    story.append(
        Paragraph(
            f"Verification Status: <b>{verification_status}</b> &nbsp;&bull;&nbsp; "
            f"Event Date: {event_dict.get('event_date', 'Not provided')} &nbsp;&bull;&nbsp; "
            f"Location: {event_dict.get('event_location') or 'Not provided'}",
            subtitle_style,
        )
    )
    story.append(HRFlowable(width="100%", thickness=1, color=ANTIQUE_GOLD, spaceAfter=12))

    # Event details summary table
    reg = event_dict.get("registered_participants")
    att = event_dict.get("actual_attendance", 0)
    rate_str = f"{(att / reg) * 100:.1f}%" if (reg and reg > 0 and att <= reg) else "N/A"
    meta_rows = [
        ["Event Type", str(event_dict.get("event_type", "workshop")).title(), "Organiser", str(event_dict.get("organiser") or "Not provided")],
        ["Registered", str(reg if reg is not None else "Not provided"), "Attended", f"{att} (Rate: {rate_str})"],
    ]
    meta_table = Table(meta_rows, colWidths=[28 * mm, 57 * mm, 28 * mm, 57 * mm])
    meta_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), SOFT_CREAM),
            ("TEXTCOLOR", (0, 0), (0, -1), FOREST_GREEN),
            ("TEXTCOLOR", (2, 0), (2, -1), FOREST_GREEN),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
            ("FONTNAME", (1, 0), (1, -1), "Helvetica"),
            ("FONTNAME", (3, 0), (3, -1), "Helvetica"),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("GRID", (0, 0), (-1, -1), 0.5, SOFT_BEIGE),
            ("PADDING", (0, 0), (-1, -1), 6),
        ])
    )
    story.append(meta_table)
    story.append(Spacer(1, 10))

    sections: Dict[str, str] = parse_markdown_sections(extract_report_body(generated_content))
    for heading, content in sections.items():
        if heading == "Report Title":
            continue
        story.append(Paragraph(_clean_md_inline(heading), h2_style))
        for raw_line in content.splitlines():
            line = raw_line.strip()
            if not line:
                continue
            if line.startswith("- ") or line.startswith("* "):
                story.append(Paragraph(f"&bull;&nbsp; {_clean_md_inline(line[2:].strip())}", bullet_style))
            else:
                story.append(Paragraph(_clean_md_inline(line), body_style))

    doc.build(story, onFirstPage=_draw_page_chrome, onLaterPages=_draw_page_chrome)
    return pdf_path
