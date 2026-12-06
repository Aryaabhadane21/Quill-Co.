from typing import Dict, Tuple
from sqlalchemy.orm import Session

from app.models.event import Event
from app.models.prompt import PromptTemplate
from app.models.report import Report
from app.models.verification import VerificationRecord
from app.schemas.event_schema import EventCreate
from app.services.ai_service import generate_text
from app.services.pdf_service import generate_report_pdf
from app.services.prompt_service import render_prompt
from app.services.verification_service import run_deterministic_verification
from app.utils.text_utils import (
    compute_missing_warnings,
    extract_report_body,
    normalize_activities,
    parse_markdown_sections,
)


def event_model_to_dict(event: Event) -> dict:
    return {
        "id": event.id,
        "event_name": event.event_name,
        "event_type": event.event_type,
        "event_date": event.event_date,
        "end_date": event.end_date,
        "event_location": event.event_location,
        "organiser": event.organiser,
        "registered_participants": event.registered_participants,
        "actual_attendance": event.actual_attendance,
        "objectives": event.objectives or [],
        "activities": event.activities or [],
        "feedback": event.feedback or [],
        "outcomes": event.outcomes or [],
        "supporting_notes": event.supporting_notes,
        "observations": event.observations,
        "discussions": event.discussions,
        "additional_details": event.additional_details,
        "uploaded_sources": event.uploaded_sources or [],
    }


def create_event_record(db: Session, payload: EventCreate) -> Event:
    event = Event(
        event_name=payload.event_name,
        event_type=payload.event_type,
        event_date=payload.event_date,
        end_date=payload.end_date,
        event_location=payload.event_location,
        organiser=payload.organiser,
        registered_participants=payload.registered_participants,
        actual_attendance=payload.actual_attendance,
        objectives=payload.objectives,
        activities=normalize_activities(payload.activities),
        feedback=payload.feedback,
        outcomes=payload.outcomes,
        supporting_notes=payload.supporting_notes,
        observations=payload.observations,
        discussions=payload.discussions,
        additional_details=payload.additional_details,
        uploaded_sources=[s.model_dump() for s in payload.uploaded_sources],
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


def persist_verification_records(db: Session, report: Report, event_dict: dict) -> str:
    db.query(VerificationRecord).filter(VerificationRecord.report_id == report.id).delete()
    overall, checks = run_deterministic_verification(event_dict, report.generated_content)
    for chk in checks:
        db.add(
            VerificationRecord(
                report_id=report.id,
                check_type=chk["check_type"],
                result=chk["result"],
                explanation=chk["explanation"],
                source_value=chk.get("source_value"),
                generated_value=chk.get("generated_value"),
            )
        )
    report.verification_status = overall
    db.commit()
    db.refresh(report)
    return overall


async def generate_and_store_report(
    db: Session, payload: EventCreate, prompt_id: str = "p2", save_as_draft: bool = False
) -> Report:
    event = create_event_record(db, payload)
    event_dict = event_model_to_dict(event)
    missing_warnings = compute_missing_warnings(event_dict)

    prompt = db.query(PromptTemplate).filter(PromptTemplate.id == prompt_id).first()
    if not prompt:
        prompt = db.query(PromptTemplate).filter(PromptTemplate.id == "p2").first()

    if save_as_draft:
        draft_content = f"# {event.event_name} — Draft Report\n\n## Event Overview\nDraft saved prior to AI generation."
        sections = parse_markdown_sections(draft_content)
        report = Report(
            event_id=event.id,
            report_title=f"{event.event_name} — Draft",
            generated_content=draft_content,
            sections_json=sections,
            selected_prompt_id=prompt.id if prompt else prompt_id,
            prompt_version=prompt.version if prompt else "v2",
            generation_mode="draft",
            status="draft",
            verification_status="Needs Review",
            missing_warnings=missing_warnings,
        )
        db.add(report)
        db.commit()
        db.refresh(report)
        return report

    rendered = render_prompt(prompt.content, event_dict)
    raw_output, mode = await generate_text(rendered, event_dict, prompt.id)
    body = extract_report_body(raw_output)
    sections = parse_markdown_sections(body)
    title = sections.get("Report Title") or f"{event.event_name} — Event Report"

    report = Report(
        event_id=event.id,
        report_title=title,
        generated_content=raw_output,
        sections_json=sections,
        selected_prompt_id=prompt.id,
        prompt_version=prompt.version,
        generation_mode=mode,
        status="generated",
        verification_status="Needs Review",
        missing_warnings=missing_warnings,
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    persist_verification_records(db, report, event_dict)

    pdf_path = generate_report_pdf(
        report.id, report.report_title, event_dict, report.generated_content, report.verification_status
    )
    report.pdf_path = str(pdf_path)
    db.commit()
    db.refresh(report)
    return report


async def regenerate_report_section(
    db: Session, report: Report, section_key: str, instructions: str = ""
) -> Report:
    event_dict = event_model_to_dict(report.event)
    current_sections: Dict[str, str] = dict(report.sections_json or parse_markdown_sections(report.generated_content))
    current_text = current_sections.get(section_key, "")

    prompt_text = (
        f"You are revising ONLY the '{section_key}' section of a professional event report.\n"
        f"Rules: Use ONLY the source facts below. Never invent numbers, dates, feedback, or outcomes.\n"
        f"Additional user instructions: {instructions or 'Improve clarity and editorial polish while preserving all facts.'}\n\n"
        f"CURRENT SECTION TEXT:\n{current_text}\n\n"
        f"SOURCE DATA:\n{event_dict}\n\n"
        f"Output ONLY the revised body text for '{section_key}' (do not include the ## heading)."
    )
    new_section_body, mode = await generate_text(prompt_text, event_dict, report.selected_prompt_id)
    if mode == "demo":
        new_section_body = current_text or "Not provided in source data."

    current_sections[section_key] = new_section_body.strip()
    rebuilt = [f"# {report.report_title}"]
    for k, v in current_sections.items():
        if k == "Report Title":
            continue
        rebuilt.append(f"\n## {k}\n{v}")

    report.sections_json = current_sections
    report.generated_content = "\n".join(rebuilt)
    db.commit()
    db.refresh(report)

    persist_verification_records(db, report, event_dict)
    pdf_path = generate_report_pdf(
        report.id, report.report_title, event_dict, report.generated_content, report.verification_status
    )
    report.pdf_path = str(pdf_path)
    db.commit()
    db.refresh(report)
    return report
