from typing import Dict, List
from sqlalchemy.orm import Session

from app.models.prompt import PromptTemplate
from app.utils.text_utils import (
    build_source_text,
    compute_locked_facts,
    compute_missing_warnings,
    detect_source_conflicts,
)

REQUIRED_SECTIONS_SPEC = """Include all 11 sections in Markdown using `# <Report Title>` followed by `## <Section Name>` headings in this exact order:
1. ## Event Overview
2. ## Event Details
3. ## Executive Summary
4. ## Objectives
5. ## Activities Conducted
6. ## Participation and Attendance
7. ## Feedback Summary
8. ## Outcomes
9. ## Recommendations
10. ## Conclusion
11. ## Data Conflicts and Missing Information"""

DEFAULT_PROMPTS: List[Dict[str, str]] = [
    {
        "id": "p1",
        "name": "Prompt 01 — The Essential",
        "subtitle": "Structured baseline prompt",
        "description": (
            "A clear, direct, zero-shot prompt designed to produce a complete professional event report "
            "with required sections and formal writing style from supplied event information."
        ),
        "version": "v2",
        "content": (
            "You are preparing a formal event report for an organisation.\n"
            "Task: Write a clear, concise, and professional report using only the event information below.\n"
            "Do not invent facts, names, feedback, outcomes, or numbers.\n\n"
            f"{REQUIRED_SECTIONS_SPEC}\n\n"
            "EVENT INFORMATION:\n{{EVENT_JSON}}\n\n"
            "SOURCE DATA:\n{{SOURCE_DATA}}"
        ),
    },
    {
        "id": "p2",
        "name": "Prompt 02 — The Editor",
        "subtitle": "Role-based editorial prompt",
        "description": (
            "A detailed role-based prompt with editorial persona, section-specific instructions, "
            "locked deterministic calculations, tone rules, and grounded recommendation guidelines."
        ),
        "version": "v2",
        "content": (
            "ROLE: Senior Documentation Specialist at an editorial publishing studio.\n"
            "CONTEXT: This report will be reviewed by leadership and archived as an official institutional record.\n\n"
            "EDITORIAL & ACCURACY RULES:\n"
            "1. Use ONLY the SOURCE DATA and LOCKED FACTS provided below.\n"
            "2. Copy every date, participant count, and percentage verbatim. Never recalculate or round.\n"
            "3. Keep Objectives (intended goals) strictly separate from Outcomes (evidenced results).\n"
            "4. If feedback, outcomes, or fields are absent, state 'Not provided' rather than inventing content.\n"
            "5. If source conflicts exist, report both values neutrally in Data Conflicts and Missing Information.\n"
            "6. Ground every recommendation in a specific [S#] source tag.\n"
            "TONE: Refined, formal, third-person, past tense, understated editorial clarity.\n\n"
            f"{REQUIRED_SECTIONS_SPEC}\n\n"
            "LOCKED FACTS (computed deterministically by code):\n{{LOCKED_FACTS}}\n\n"
            "CODE-DETECTED CONFLICTS:\n{{CONFLICTS}}\n\n"
            "MISSING FIELD WARNINGS:\n{{MISSING_WARNINGS}}\n\n"
            "SOURCE DATA:\n{{SOURCE_DATA}}"
        ),
    },
    {
        "id": "p3",
        "name": "Prompt 03 — The Verified",
        "subtitle": "Source-grounded & audit-first prompt",
        "description": (
            "A three-pass, source-grounded prompt that extracts structured facts with [S#] citations, "
            "audits missing or contradictory records, distinguishes (FACT) from (INTERPRETATION), and appends a self-check."
        ),
        "version": "v2",
        "content": (
            "Work in three explicit passes using ONLY SOURCE DATA and LOCKED FACTS.\n\n"
            "PASS 1 — STRUCTURED FACT EXTRACTION:\n"
            "Output a Markdown table (Field | Value | Source Tag) covering event name, type, date, location, "
            "organiser, registered participants, actual attendance, objectives, activities, feedback, outcomes, and notes. "
            "Write NOT PROVIDED if absent.\n\n"
            "PASS 2 — SOURCE AUDIT:\n"
            "List (a) missing fields and (b) contradictions between source records, quoting both values without resolving them.\n"
            "Known code-detected conflicts:\n{{CONFLICTS}}\n\n"
            "Then print the exact marker line:\n---REPORT---\n"
            "Write the full report using ONLY Pass 1 facts.\n"
            f"{REQUIRED_SECTIONS_SPEC}\n"
            "In Event Details, Participation and Attendance, Feedback Summary, and Outcomes, tag each statement "
            "with (FACT) and cite its [S#] tag. Never place an (INTERPRETATION) inside Outcomes.\n"
            "Each recommendation must cite its supporting [S#] tag.\n\n"
            "Then print the exact marker line:\n---CHECKLIST---\n"
            "Verify yes/no with one line of evidence for: dates preserved; numbers preserved; no invented feedback or outcomes; "
            "conflicts flagged; missing fields listed.\n\n"
            "LOCKED FACTS:\n{{LOCKED_FACTS}}\n\n"
            "SOURCE DATA:\n{{SOURCE_DATA}}"
        ),
    },
]


def seed_default_prompts(db: Session) -> None:
    for item in DEFAULT_PROMPTS:
        existing = db.query(PromptTemplate).filter(PromptTemplate.id == item["id"]).first()
        if not existing:
            db.add(PromptTemplate(**item))
    db.commit()


def render_prompt(template_content: str, event_dict: dict) -> str:
    import json

    _, locked_text = compute_locked_facts(event_dict)
    conflicts = detect_source_conflicts(event_dict)
    missing = compute_missing_warnings(event_dict)
    source_text = build_source_text(event_dict)

    rendered = template_content
    rendered = rendered.replace("{{EVENT_JSON}}", json.dumps(event_dict, indent=2, default=str))
    rendered = rendered.replace("{{LOCKED_FACTS}}", locked_text)
    rendered = rendered.replace("{{CONFLICTS}}", "\n".join(conflicts) if conflicts else "None detected")
    rendered = rendered.replace("{{MISSING_WARNINGS}}", "\n".join(missing) if missing else "None")
    rendered = rendered.replace("{{SOURCE_DATA}}", source_text)
    return rendered
