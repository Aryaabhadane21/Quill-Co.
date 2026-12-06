from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import relationship

from app.database.connection import Base


def utcnow():
    return datetime.now(timezone.utc)


class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(Integer, ForeignKey("events.id", ondelete="CASCADE"), nullable=False)
    report_title = Column(String(255), nullable=False)
    generated_content = Column(Text, nullable=False)
    sections_json = Column(JSON, nullable=False, default=dict)
    selected_prompt_id = Column(String(50), nullable=False, default="p2")
    prompt_version = Column(String(50), nullable=False, default="v2")
    generation_mode = Column(String(50), nullable=False, default="ai")  # 'ai' or 'demo'
    status = Column(String(50), nullable=False, default="draft")  # 'draft', 'generated', 'reviewed'
    verification_status = Column(String(50), nullable=False, default="Needs Review")  # 'Verified', 'Warning', 'Needs Review'
    missing_warnings = Column(JSON, nullable=False, default=list)
    pdf_path = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    event = relationship("Event", back_populates="reports")
    verification_records = relationship(
        "VerificationRecord", back_populates="report", cascade="all, delete-orphan"
    )
