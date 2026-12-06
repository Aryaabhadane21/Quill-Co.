from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.report import Report
from app.schemas.report_schema import (
    DashboardStatsResponse,
    ReportGenerateRequest,
    ReportResponse,
    ReportSummaryResponse,
    ReportUpdateRequest,
    SectionRegenerateRequest,
)
from app.services.extraction_service import process_uploaded_file
from app.services.pdf_service import generate_report_pdf
from app.services.report_service import (
    event_model_to_dict,
    generate_and_store_report,
    persist_verification_records,
    regenerate_report_section,
)
from app.utils.text_utils import parse_markdown_sections

router = APIRouter(prefix="/api/reports", tags=["reports"])


def _to_summary(report: Report) -> ReportSummaryResponse:
    return ReportSummaryResponse(
        id=report.id,
        event_id=report.event_id,
        report_title=report.report_title,
        event_name=report.event.event_name if report.event else report.report_title,
        event_type=report.event.event_type if report.event else "event",
        event_date=report.event.event_date if report.event else "",
        selected_prompt_id=report.selected_prompt_id,
        generation_mode=report.generation_mode,
        status=report.status,
        verification_status=report.verification_status,
        has_pdf=bool(report.pdf_path and Path(report.pdf_path).exists()),
        created_at=report.created_at,
        updated_at=report.updated_at,
    )


@router.get("/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(db: Session = Depends(get_db)):
    reports = db.query(Report).order_by(Report.updated_at.desc()).all()
    now = datetime.now(timezone.utc)
    this_month = sum(
        1 for r in reports
        if r.created_at and r.created_at.year == now.year and r.created_at.month == now.month
    )
    pending_reviews = sum(1 for r in reports if r.verification_status in ("Needs Review", "Warning"))
    verified_reports = sum(1 for r in reports if r.verification_status == "Verified")
    recent = [_to_summary(r) for r in reports[:5]]
    return DashboardStatsResponse(
        total_reports=len(reports),
        reports_this_month=this_month,
        pending_reviews=pending_reviews,
        verified_reports=verified_reports,
        recent_reports=recent,
    )


@router.post("/upload")
async def upload_source_file(file: UploadFile = File(...)):
    content = await file.read()
    try:
        return process_uploaded_file(file.filename or "", content)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/generate", response_model=ReportResponse)
async def generate_report(payload: ReportGenerateRequest, db: Session = Depends(get_db)):
    try:
        report = await generate_and_store_report(
            db=db,
            payload=payload.event,
            prompt_id=payload.prompt_id,
            save_as_draft=payload.save_as_draft,
        )
        return report
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to generate report: {exc}")


@router.get("", response_model=List[ReportSummaryResponse])
def list_reports(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    verification_status: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    reports = db.query(Report).order_by(Report.updated_at.desc()).all()
    out: List[ReportSummaryResponse] = []
    for r in reports:
        summary = _to_summary(r)
        if search:
            q = search.lower()
            if q not in summary.report_title.lower() and q not in summary.event_name.lower() and q not in summary.event_type.lower():
                continue
        if status and summary.status.lower() != status.lower():
            continue
        if verification_status and summary.verification_status.lower() != verification_status.lower():
            continue
        out.append(summary)
    return out


@router.get("/{report_id}", response_model=ReportResponse)
def get_report(report_id: int, db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")
    return report


@router.put("/{report_id}", response_model=ReportResponse)
def update_report(report_id: int, payload: ReportUpdateRequest, db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")

    if payload.report_title is not None:
        report.report_title = payload.report_title.strip() or report.report_title
    if payload.sections_json is not None:
        report.sections_json = payload.sections_json
        rebuilt = [f"# {report.report_title}"]
        for k, v in payload.sections_json.items():
            if k == "Report Title":
                continue
            rebuilt.append(f"\n## {k}\n{v}")
        report.generated_content = "\n".join(rebuilt)
    elif payload.generated_content is not None:
        report.generated_content = payload.generated_content
        report.sections_json = parse_markdown_sections(payload.generated_content)
    if payload.status is not None:
        report.status = payload.status

    db.commit()
    db.refresh(report)

    event_dict = event_model_to_dict(report.event)
    persist_verification_records(db, report, event_dict)
    pdf_path = generate_report_pdf(
        report.id, report.report_title, event_dict, report.generated_content, report.verification_status
    )
    report.pdf_path = str(pdf_path)
    db.commit()
    db.refresh(report)
    return report


@router.post("/{report_id}/regenerate-section", response_model=ReportResponse)
async def regenerate_section(report_id: int, payload: SectionRegenerateRequest, db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")
    try:
        return await regenerate_report_section(db, report, payload.section_key, payload.instructions or "")
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc))


@router.delete("/{report_id}")
def delete_report(report_id: int, db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")
    if report.pdf_path:
        p = Path(report.pdf_path)
        if p.exists():
            p.unlink(missing_ok=True)
    db.delete(report)
    db.commit()
    return {"deleted": True, "report_id": report_id}


@router.get("/{report_id}/pdf")
def download_report_pdf(report_id: int, db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")
    pdf_path = Path(report.pdf_path) if report.pdf_path else None
    if not pdf_path or not pdf_path.exists():
        event_dict = event_model_to_dict(report.event)
        pdf_path = generate_report_pdf(
            report.id, report.report_title, event_dict, report.generated_content, report.verification_status
        )
        report.pdf_path = str(pdf_path)
        db.commit()
    safe_title = "".join(c if c.isalnum() or c in "-_ " else "_" for c in report.report_title).strip().replace(" ", "_")
    return FileResponse(
        path=str(pdf_path),
        media_type="application/pdf",
        filename=f"{safe_title or f'report_{report_id}'}.pdf",
    )
