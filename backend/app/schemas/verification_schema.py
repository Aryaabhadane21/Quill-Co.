from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel


class VerificationRecordResponse(BaseModel):
    id: int
    report_id: int
    check_type: str
    result: str  # 'Verified', 'Warning', 'Needs Review'
    explanation: str
    source_value: Optional[str] = None
    generated_value: Optional[str] = None
    verified_at: datetime

    model_config = {"from_attributes": True}


class VerificationRunResponse(BaseModel):
    report_id: int
    overall_status: str  # 'Verified', 'Warning', 'Needs Review'
    verified_count: int
    warning_count: int
    needs_review_count: int
    records: List[VerificationRecordResponse]
