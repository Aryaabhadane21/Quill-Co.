from app.database.connection import Base, SessionLocal, engine
from app.models import Event, PromptTemplate, Report, VerificationRecord  # noqa: F401
from app.services.prompt_service import seed_default_prompts


def init_db() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_default_prompts(db)
    finally:
        db.close()
