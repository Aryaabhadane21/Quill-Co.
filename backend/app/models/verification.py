from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database.connection import Base


def utcnow():
    return datetime.now(timezone.utc)


class VerificationRecord(Base):
    __tablename__ = "verification_records"

    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("reports.id", ondelete="CASCADE"), nullable=False)
    check_type = Column(String(100), nullable=False)
    result = Column(String(50), nullable=False)  # 'Verified', 'Warning', 'Needs Review'
    explanation = Column(Text, nullable=False)
    source_value = Column(Text, nullable=True)
    generated_value = Column(Text, nullable=True)
    verified_at = Column(DateTime, default=utcnow, nullable=False)

    report = relationship("Report", back_populates="verification_records")
