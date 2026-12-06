# Quill & Co. — AI-Based Professional Report & Documentation Assistant
**Thoughtfully documented. Professionally presented.**  
*Full-Stack Editorial Documentation & Prompt Verification Platform*

---

Deployment Link: https://quill-and-co.vercel.app/

## Folder Structure

```text
Quill & Co./
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI entrypoint & CORS
│   │   ├── config.py                # Server-side env & storage config
│   │   ├── api/                     # REST endpoints (reports, prompts, verification, samples, settings)
│   │   ├── models/                  # SQLAlchemy ORM models (Event, Report, PromptTemplate, VerificationRecord)
│   │   ├── schemas/                 # Pydantic validation schemas
│   │   ├── services/                # AI, prompt, extraction, verification, PDF, report, sample services
│   │   ├── database/                # SQLite connection & initialization
│   │   ├── storage/                 # Persisted SQLite DB, generated PDFs, uploaded source files
│   │   └── utils/                   # Deterministic date/number/conflict/section utilities
│   ├── tests/
│   │   └── test_case_study.py       # 5 core test scenarios + PDF/API checks
│   ├── requirements.txt
│   └── .env.example
├── src/
│   ├── components/                  # Layout, StatusBadge
│   ├── pages/                       # Overview, CreateReport, ReportPreview, PromptStudio, Verification, MyReports, SampleReports, Settings
│   ├── services/api.ts              # Typed backend API client
│   ├── App.tsx
│   ├── index.css                    # Warm Ivory / Forest Green / Antique Gold editorial theme
│   └── main.tsx
├── index.html
├── package.json
├── vite.config.ts                   # Vite + Tailwind CSS + /api proxy to FastAPI
└── .env.example
```

---

## Installation

### 1. Backend (Python 3.11+)
```bash
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements.txt
```

### 2. Frontend (Node.js 20+)
```bash
npm install --legacy-peer-deps
```

---

## Environment Configuration

Copy `.env.example` to `.env` in the workspace root (or `backend/.env`) and set your server-side Gemini API credentials:

```env
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=gemini-flash-lite-latest
```

- API keys are read **strictly server-side** by `backend/app/config.py` and are never exposed to the browser.
- If `GEMINI_API_KEY` is left blank, the backend automatically operates in a clearly labelled **Demo Fallback Mode** so all workflows remain testable without fabricating AI claims.

---

## Running the Application

### Start the Backend (FastAPI + SQLite)
SQLite tables and the 3 default prompts (`p1`, `p2`, `p3`) are initialized automatically on startup:

```bash
cd backend
.venv/bin/uvicorn app.main:app --reload --port 8000
```

### Start the Frontend (React + Vite)
In a separate terminal from the workspace root:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests to `http://127.0.0.1:8000`.

---

## Testing

### Automated Backend & Verification Tests
```bash
backend/.venv/bin/pytest backend/tests/test_case_study.py -v
```

### Frontend Type-Check & Production Build
```bash
npm run check
npm run build
```
