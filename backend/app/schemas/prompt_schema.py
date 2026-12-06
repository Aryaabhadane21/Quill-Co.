from datetime import datetime
from typing import Dict, List, Optional
from pydantic import BaseModel

from app.schemas.event_schema import EventCreate


class PromptResponse(BaseModel):
    id: str
    name: str
    subtitle: str
    description: str
    content: str
    version: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class PromptUpdateRequest(BaseModel):
    name: Optional[str] = None
    subtitle: Optional[str] = None
    description: Optional[str] = None
    content: Optional[str] = None
    version: Optional[str] = None


class PromptCompareRequest(BaseModel):
    event: EventCreate
    prompt_ids: List[str] = ["p1", "p2", "p3"]


class PromptRubricScores(BaseModel):
    completeness: int
    factual_accuracy: int
    date_accuracy: int
    numerical_accuracy: int
    clarity: int
    professional_tone: int
    structure: int
    summary_quality: int
    recommendation_relevance: int
    unsupported_claims: int  # 5 = 0 unsupported claims, lower = more unsupported claims
    total_score: int
    max_score: int = 50


class PromptCompareItem(BaseModel):
    prompt_id: str
    prompt_name: str
    generation_mode: str
    elapsed_seconds: float
    generated_content: str
    verification_status: str
    issues: List[str]
    unsupported_numbers: List[str]
    missing_sections: List[str]
    rubric: PromptRubricScores


class PromptCompareResponse(BaseModel):
    event_name: str
    results: List[PromptCompareItem]
    recommended_prompt_id: str
    recommendation_reason: str
