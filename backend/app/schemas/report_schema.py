from datetime import datetime
from typing import Dict, List, Optional
from pydantic import BaseModel, Field

from app.schemas.event_schema import EventCreate, EventResponse
from app.schemas.verification_schema import VerificationRecordResponse


class ReportGenerateRequest(BaseModel):
    event: EventCreate
    prompt_id: str = Field(default="p2")
    save_as_draft: bool = False


class ReportUpdateRequest(BaseModel):
    report_title: Optional[str] = None
    generated_content: Optional[str] = None
    sections_json: Optional[Dict[str, str]] = None
    status: Optional[str] = None


class SectionRegenerateRequest(BaseModel):
    section_key: str
    instructions: Optional[str] = None


class ReportResponse(BaseModel):
    id: int
    event_id: int
    report_title: str
    generated_content: str
    sections_json: Dict[str, str]
    selected_prompt_id: str
    prompt_version: str
    generation_mode: str
    status: str
    verification_status: str
    missing_warnings: List[str]
    pdf_path: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    event: Optional[EventResponse] = None
    verification_records: List[VerificationRecordResponse] = Field(default_factory=list)

    model_config = {"from_attributes": True}


class ReportSummaryResponse(BaseModel):
    id: int
    event_id: int
    report_title: str
    event_name: str
    event_type: str
    event_date: str
    selected_prompt_id: str
    generation_mode: str
    status: str
    verification_status: str
    has_pdf: bool
    created_at: datetime
    updated_at: datetime


class DashboardStatsResponse(BaseModel):
    total_reports: int
    reports_this_month: int
    pending_reviews: int
    verified_reports: int
    recent_reports: List[ReportSummaryResponse]
