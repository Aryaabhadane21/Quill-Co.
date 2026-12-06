import time
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.prompt import PromptTemplate
from app.schemas.prompt_schema import (
    PromptCompareItem,
    PromptCompareRequest,
    PromptCompareResponse,
    PromptResponse,
    PromptRubricScores,
    PromptUpdateRequest,
)
from app.services.ai_service import generate_text
from app.services.prompt_service import render_prompt
from app.services.verification_service import run_deterministic_verification, score_prompt_output
from app.utils.text_utils import normalize_activities

router = APIRouter(prefix="/api/prompts", tags=["prompts"])


@router.get("", response_model=List[PromptResponse])
def list_prompts(db: Session = Depends(get_db)):
    return db.query(PromptTemplate).order_by(PromptTemplate.id.asc()).all()


@router.get("/{prompt_id}", response_model=PromptResponse)
def get_prompt(prompt_id: str, db: Session = Depends(get_db)):
    prompt = db.query(PromptTemplate).filter(PromptTemplate.id == prompt_id).first()
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt template not found.")
    return prompt


@router.put("/{prompt_id}", response_model=PromptResponse)
def update_prompt(prompt_id: str, payload: PromptUpdateRequest, db: Session = Depends(get_db)):
    prompt = db.query(PromptTemplate).filter(PromptTemplate.id == prompt_id).first()
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt template not found.")
    if payload.name is not None:
        prompt.name = payload.name
    if payload.subtitle is not None:
        prompt.subtitle = payload.subtitle
    if payload.description is not None:
        prompt.description = payload.description
    if payload.content is not None:
        prompt.content = payload.content
    if payload.version is not None:
        prompt.version = payload.version
    db.commit()
    db.refresh(prompt)
    return prompt


@router.post("/compare", response_model=PromptCompareResponse)
async def compare_prompts(payload: PromptCompareRequest, db: Session = Depends(get_db)):
    event_dict = payload.event.model_dump()
    event_dict["activities"] = normalize_activities(event_dict.get("activities") or [])

    prompts = (
        db.query(PromptTemplate)
        .filter(PromptTemplate.id.in_(payload.prompt_ids))
        .order_by(PromptTemplate.id.asc())
        .all()
    )
    if not prompts:
        raise HTTPException(status_code=404, detail="No matching prompts found.")

    results: List[PromptCompareItem] = []
    for p in prompts:
        rendered = render_prompt(p.content, event_dict)
        t0 = time.perf_counter()
        try:
            generated, mode = await generate_text(rendered, event_dict, p.id)
        except RuntimeError as exc:
            raise HTTPException(status_code=502, detail=f"{p.name} failed: {exc}")
        elapsed = round(time.perf_counter() - t0, 2)

        overall, _ = run_deterministic_verification(event_dict, generated)
        rubric_dict, issues, unsupported_nums, missing_sections = score_prompt_output(event_dict, generated)

        results.append(
            PromptCompareItem(
                prompt_id=p.id,
                prompt_name=p.name,
                generation_mode=mode,
                elapsed_seconds=elapsed,
                generated_content=generated,
                verification_status=overall,
                issues=issues,
                unsupported_numbers=unsupported_nums,
                missing_sections=missing_sections,
                rubric=PromptRubricScores(**rubric_dict),
            )
        )

    best = max(
        results,
        key=lambda r: (r.rubric.total_score, r.rubric.unsupported_claims, -len(r.issues)),
    )
    reason = (
        f"{best.prompt_name} scored {best.rubric.total_score}/{best.rubric.max_score} on the factual & editorial rubric "
        f"with {len(best.unsupported_numbers)} unsupported number(s) and {len(best.issues)} flagged issue(s)."
    )

    return PromptCompareResponse(
        event_name=event_dict.get("event_name", "Event"),
        results=results,
        recommended_prompt_id=best.prompt_id,
        recommendation_reason=reason,
    )
