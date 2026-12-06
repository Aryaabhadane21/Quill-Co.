from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, String, Text

from app.database.connection import Base


def utcnow():
    return datetime.now(timezone.utc)


class PromptTemplate(Base):
    __tablename__ = "prompts"

    id = Column(String(50), primary_key=True, index=True)  # 'p1', 'p2', 'p3'
    name = Column(String(120), nullable=False)
    subtitle = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    content = Column(Text, nullable=False)
    version = Column(String(50), nullable=False, default="v2")
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)
