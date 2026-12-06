from fastapi import APIRouter, HTTPException
from app.services.sample_service import get_all_samples, get_sample_by_id

router = APIRouter(prefix="/api/samples", tags=["samples"])


@router.get("")
def list_samples():
    return get_all_samples()


@router.get("/{sample_id}")
def get_sample(sample_id: str):
    sample = get_sample_by_id(sample_id)
    if not sample:
        raise HTTPException(status_code=404, detail="Sample report not found.")
    return sample
