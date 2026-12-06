from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Integer, JSON, String, Text
from sqlalchemy.orm import relationship

from app.database.connection import Base


def utcnow():
    return datetime.now(timezone.utc)


class Event(Base):
    __tablename__ = "events"

    id = Column(Integer, primary_key=True, index=True)
    event_name = Column(String(255), nullable=False)
    event_type = Column(String(100), nullable=False, default="workshop")
    event_date = Column(String(50), nullable=False)
    end_date = Column(String(50), nullable=True)
    event_location = Column(String(255), nullable=True)
    organiser = Column(String(255), nullable=True)
    registered_participants = Column(Integer, nullable=True)
    actual_attendance = Column(Integer, nullable=False, default=0)
    objectives = Column(JSON, nullable=False, default=list)
    activities = Column(JSON, nullable=False, default=list)
    feedback = Column(JSON, nullable=False, default=list)
    outcomes = Column(JSON, nullable=False, default=list)
    supporting_notes = Column(Text, nullable=True)
    observations = Column(Text, nullable=True)
    discussions = Column(Text, nullable=True)
    additional_details = Column(Text, nullable=True)
    uploaded_sources = Column(JSON, nullable=False, default=list)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    reports = relationship("Report", back_populates="event", cascade="all, delete-orphan")
