from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.report import Report
from app.models.verification import VerificationRecord
from app.schemas.verification_schema import VerificationRunResponse
from app.services.report_service import event_model_to_dict, persist_verification_records

router = APIRouter(prefix="/api/verification", tags=["verification"])


@router.post("/{report_id}", response_model=VerificationRunResponse)
def run_verification(report_id: int, db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")
    event_dict = event_model_to_dict(report.event)
    overall = persist_verification_records(db, report, event_dict)
    records = db.query(VerificationRecord).filter(VerificationRecord.report_id == report_id).all()
    return VerificationRunResponse(
        report_id=report_id,
        overall_status=overall,
        verified_count=sum(1 for r in records if r.result == "Verified"),
        warning_count=sum(1 for r in records if r.result == "Warning"),
        needs_review_count=sum(1 for r in records if r.result == "Needs Review"),
        records=records,
    )


@router.get("/{report_id}", response_model=VerificationRunResponse)
def get_verification(report_id: int, db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")
    records = db.query(VerificationRecord).filter(VerificationRecord.report_id == report_id).all()
    if not records:
        return run_verification(report_id, db)
    return VerificationRunResponse(
        report_id=report_id,
        overall_status=report.verification_status,
        verified_count=sum(1 for r in records if r.result == "Verified"),
        warning_count=sum(1 for r in records if r.result == "Warning"),
        needs_review_count=sum(1 for r in records if r.result == "Needs Review"),
        records=records,
    )
