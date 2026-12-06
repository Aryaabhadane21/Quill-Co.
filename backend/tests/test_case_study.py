import sys
from pathlib import Path

# Ensure backend/ is on sys.path
BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from fastapi.testclient import TestClient  # noqa: E402
from app.main import app  # noqa: E402
from app.services.ai_service import _generate_demo_report  # noqa: E402
from app.services.extraction_service import process_uploaded_file  # noqa: E402
from app.services.pdf_service import generate_report_pdf  # noqa: E402
from app.services.verification_service import run_deterministic_verification  # noqa: E402
from app.utils.text_utils import compute_locked_facts, detect_source_conflicts  # noqa: E402

client = TestClient(app)


def test_1_complete_event_information():
    """Test 1 — Complete Event Information: generates complete, verified structured report."""
    event = {
        "event_name": "Web Development Training Workshop",
        "event_type": "workshop",
        "event_date": "2026-11-15",
        "event_location": "Hall B",
        "organiser": "Department of Computer Science",
        "registered_participants": 40,
        "actual_attendance": 35,
        "objectives": ["Introduce HTML, CSS and JavaScript basics", "Build a simple web page"],
        "activities": [{"name": "HTML & CSS Session", "duration": "60 minutes", "description": "Core layout"}],
        "supporting_notes": "Live demo held attention.",
        "feedback": ["Loved the live demo", "Handouts would help"],
        "outcomes": ["32 students completed the practice page"],
    }
    report = _generate_demo_report(event, "p2")
    overall, checks = run_deterministic_verification(event, report)
    assert overall == "Verified"
    assert all(c["result"] == "Verified" for c in checks)


def test_2_missing_information():
    """Test 2 — Missing Information: flags missing fields without fabricating feedback or outcomes."""
    event = {
        "event_name": "Faculty Development Seminar",
        "event_type": "seminar",
        "event_date": "2026-10-08",
        "registered_participants": 25,
        "actual_attendance": 21,
        "objectives": ["Explain outcome-based assessment"],
        "activities": [{"name": "Keynote", "description": "Overview"}],
        "feedback": [],
        "outcomes": [],
    }
    report = _generate_demo_report(event, "p2")
    overall, checks = run_deterministic_verification(event, report)
    assert overall == "Verified"
    assert "not provided" in report.lower()


def test_3_numerical_verification():
    """Test 3 — Numerical Verification: preserves registered/attended counts and deterministic rate."""
    event = {
        "event_name": "Data Analytics Bootcamp",
        "event_type": "training",
        "event_date": "2026-09-27",
        "registered_participants": 120,
        "actual_attendance": 97,
        "objectives": ["Teach spreadsheet analysis"],
        "activities": [{"name": "Pivot Tables", "duration": "60 minutes", "description": "Lab"}],
        "feedback": ["Pivot tables were the best part"],
        "outcomes": ["Quiz average 7.4 out of 10"],
    }
    pct, _ = compute_locked_facts(event)
    assert pct == "80.8"

    # Bad report claiming all 120 attended must be flagged Needs Review
    bad_report = "# Data Analytics Bootcamp\n\nOn 2026-09-27, all 120 registered participants attended."
    overall, checks = run_deterministic_verification(event, bad_report)
    assert overall == "Needs Review"
    att_check = next(c for c in checks if c["check_type"] == "Attendance Figures")
    assert att_check["result"] == "Needs Review"


def test_4_contradictory_information():
    """Test 4 — Contradictory Information: flags date and headcount conflicts between form and notes."""
    event = {
        "event_name": "Cyber Safety Awareness Session",
        "event_type": "workshop",
        "event_date": "2026-11-20",
        "registered_participants": 50,
        "actual_attendance": 42,
        "objectives": ["Raise awareness of phishing"],
        "activities": [{"name": "Phishing Talk", "description": "Threat examples"}],
        "supporting_notes": "The session was held on 21 November 2026. 45 participants signed in at the desk.",
        "feedback": ["Very practical"],
        "outcomes": ["Participants completed the quiz"],
    }
    conflicts = detect_source_conflicts(event)
    assert len(conflicts) == 2
    assert any("2026-11-21" in c for c in conflicts)
    assert any("45" in c for c in conflicts)

    report = _generate_demo_report(event, "p3")
    overall, _ = run_deterministic_verification(event, report)
    assert overall == "Warning"


def test_5_unstructured_notes_and_uploads():
    """Test 5 — Unstructured Notes & File Upload: extracts .txt/.csv safely and rejects unsupported types."""
    txt_meta = process_uploaded_file("notes.txt", b"Informal note: wifi was down, 28 students attended.")
    assert txt_meta["file_type"] == ".txt"
    assert "wifi was down" in txt_meta["extracted_summary"]

    csv_meta = process_uploaded_file("attendance.csv", b"Name,Attended\nAsha,Yes\nRahul,Yes\n")
    assert csv_meta["file_type"] == ".csv"
    assert "Asha" in csv_meta["extracted_summary"]

    try:
        process_uploaded_file("scan.pdf", b"%PDF-1.4")
        assert False, "Unsupported .pdf upload should raise ValueError"
    except ValueError as exc:
        assert "Unsupported file format" in str(exc)


def test_pdf_and_api_endpoints():
    """Verify FastAPI health, prompts, samples, settings, and PDF generation."""
    with TestClient(app) as tc:
        assert tc.get("/api/health").status_code == 200
        prompts = tc.get("/api/prompts").json()
        assert len(prompts) == 3
        samples = tc.get("/api/samples").json()
        assert len(samples) == 2
        settings = tc.get("/api/settings").json()
        assert "ai_configured" in settings
        assert "GEMINI_API_KEY" not in str(settings)

    pdf_path = generate_report_pdf(
        report_id=9999,
        report_title="Verification Test PDF",
        event_dict={"event_name": "Test", "event_type": "workshop", "event_date": "2026-11-15", "registered_participants": 40, "actual_attendance": 35},
        generated_content="# Verification Test PDF\n\n## Event Overview\nTest overview.",
        verification_status="Verified",
    )
    assert pdf_path.exists()
    pdf_path.unlink(missing_ok=True)
