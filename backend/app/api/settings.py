import json
from fastapi import APIRouter
from pydantic import BaseModel

from app.config import GEMINI_MODEL, PDF_STORAGE_DIR, SETTINGS_FILE
from app.services.ai_service import is_ai_configured

router = APIRouter(prefix="/api/settings", tags=["settings"])

DEFAULT_SETTINGS = {
    "organisation_name": "Quill & Co. Editorial Studio",
    "default_prompt_id": "p2",
    "default_tone": "Formal British Editorial",
    "include_fact_tags": True,
    "auto_generate_pdf": True,
}


class SettingsUpdate(BaseModel):
    organisation_name: str
    default_prompt_id: str
    default_tone: str
    include_fact_tags: bool
    auto_generate_pdf: bool


def _load_settings() -> dict:
    if SETTINGS_FILE.exists():
        try:
            return {**DEFAULT_SETTINGS, **json.loads(SETTINGS_FILE.read_text())}
        except Exception:
            pass
    return dict(DEFAULT_SETTINGS)


@router.get("")
def get_settings():
    data = _load_settings()
    return {
        **data,
        "ai_configured": is_ai_configured(),
        "ai_provider": "Google Gemini (Server-side)",
        "ai_model": GEMINI_MODEL,
        "storage_location": str(PDF_STORAGE_DIR),
        "app_version": "1.0.0",
        "privacy_notice": (
            "API credentials remain strictly server-side in environment variables and are never exposed to the browser. "
            "Reports and uploaded source records are stored locally in SQLite and local filesystem storage."
        ),
    }


@router.put("")
def update_settings(payload: SettingsUpdate):
    SETTINGS_FILE.write_text(json.dumps(payload.model_dump(), indent=2))
    return get_settings()
