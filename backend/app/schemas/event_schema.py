from datetime import datetime
from typing import List, Optional, Union
from pydantic import BaseModel, Field, field_validator


class ActivityItem(BaseModel):
    name: str
    description: str = ""
    duration: Optional[str] = None
    notes: Optional[str] = None


class UploadedSourceMeta(BaseModel):
    filename: str
    file_type: str
    size_bytes: int
    extracted_summary: str
    raw_preview: Optional[str] = None


class EventCreate(BaseModel):
    event_name: str = Field(..., min_length=1, max_length=255)
    event_type: str = Field(default="workshop", max_length=100)
    event_date: str = Field(..., min_length=4, max_length=50)
    end_date: Optional[str] = None
    event_location: Optional[str] = None
    organiser: Optional[str] = None
    registered_participants: Optional[int] = Field(default=None, ge=0)
    actual_attendance: int = Field(default=0, ge=0)
    objectives: List[str] = Field(default_factory=list)
    activities: List[Union[ActivityItem, str]] = Field(default_factory=list)
    feedback: List[str] = Field(default_factory=list)
    outcomes: List[str] = Field(default_factory=list)
    supporting_notes: Optional[str] = None
    observations: Optional[str] = None
    discussions: Optional[str] = None
    additional_details: Optional[str] = None
    uploaded_sources: List[UploadedSourceMeta] = Field(default_factory=list)

    @field_validator("event_name", "event_date")
    @classmethod
    def not_blank(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Field cannot be empty")
        return v.strip()


class EventResponse(BaseModel):
    id: int
    event_name: str
    event_type: str
    event_date: str
    end_date: Optional[str] = None
    event_location: Optional[str] = None
    organiser: Optional[str] = None
    registered_participants: Optional[int] = None
    actual_attendance: int
    objectives: List[str]
    activities: List[dict]
    feedback: List[str]
    outcomes: List[str]
    supporting_notes: Optional[str] = None
    observations: Optional[str] = None
    discussions: Optional[str] = None
    additional_details: Optional[str] = None
    uploaded_sources: List[dict]
    created_at: datetime

    model_config = {"from_attributes": True}
