from pathlib import Path
import os
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent  # workspace root or backend/
WORKSPACE_DIR = BASE_DIR.parent if BASE_DIR.name == "backend" else BASE_DIR

# Load root .env first, then backend/.env if present
load_dotenv(WORKSPACE_DIR / ".env")
load_dotenv(BASE_DIR / ".env", override=True)

STORAGE_DIR = Path(__file__).resolve().parent / "storage"
PDF_STORAGE_DIR = STORAGE_DIR / "pdfs"
UPLOAD_STORAGE_DIR = STORAGE_DIR / "uploads"
DB_PATH = STORAGE_DIR / "quill_and_co.db"
SETTINGS_FILE = STORAGE_DIR / "settings.json"

STORAGE_DIR.mkdir(parents=True, exist_ok=True)
PDF_STORAGE_DIR.mkdir(parents=True, exist_ok=True)
UPLOAD_STORAGE_DIR.mkdir(parents=True, exist_ok=True)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip().strip('"').strip("'")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-flash-lite-latest").strip().strip('"').strip("'") or "gemini-flash-lite-latest"
MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_UPLOAD_EXTENSIONS = {".txt", ".csv", ".xlsx"}
