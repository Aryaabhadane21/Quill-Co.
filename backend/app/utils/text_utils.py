import re
from typing import Dict, List, Optional, Tuple

MONTHS = [
    "january", "february", "march", "april", "may", "june",
    "july", "august", "september", "october", "november", "december",
]

MANDATORY_SECTIONS = [
    "Report Title",
    "Event Overview",
    "Event Details",
    "Executive Summary",
    "Objectives",
    "Activities Conducted",
    "Participation and Attendance",
    "Feedback Summary",
    "Outcomes",
    "Recommendations",
    "Conclusion",
]


def extract_dates(text: str) -> List[str]:
    """Extract ISO YYYY-MM-DD dates from free text (including '15 November 2026' forms)."""
    if not text:
        return []
    found: List[str] = []
    for m in re.finditer(r"\b(\d{4})-(\d{2})-(\d{2})\b", text):
        found.append(m.group(0))
    month_pattern = "|".join(MONTHS)
    for m in re.finditer(
        rf"\b(\d{{1,2}})(?:st|nd|rd|th)?\s+({month_pattern})\s+(\d{{4}})\b",
        text,
        re.IGNORECASE,
    ):
        day = int(m.group(1))
        month_idx = MONTHS.index(m.group(2).lower()) + 1
        year = m.group(3)
        found.append(f"{year}-{month_idx:02d}-{day:02d}")
    # Preserve order, deduplicate
    return list(dict.fromkeys(found))


def normalize_activities(activities: list) -> List[dict]:
    normalized = []
    for item in activities or []:
        if isinstance(item, str):
            s = item.strip()
            if s:
                normalized.append({"name": s, "description": "", "duration": None, "notes": None})
        elif isinstance(item, dict):
            name = str(item.get("name", "")).strip()
            if name:
                normalized.append({
                    "name": name,
                    "description": str(item.get("description") or "").strip(),
                    "duration": item.get("duration"),
                    "notes": item.get("notes"),
                })
        elif hasattr(item, "model_dump"):
            d = item.model_dump()
            if d.get("name", "").strip():
                normalized.append(d)
    return normalized


def compute_locked_facts(event_dict: dict) -> Tuple[Optional[str], str]:
    """Deterministic facts & attendance rate computed by code, never by the LLM."""
    name = event_dict.get("event_name", "")
    event_date = event_dict.get("event_date", "")
    end_date = event_dict.get("end_date")
    registered = event_dict.get("registered_participants")
    attended = event_dict.get("actual_attendance", 0)

    date_str = f"{event_date} to {end_date}" if end_date else event_date
    lines = [
        f"Event name: {name}",
        f"Event type: {event_dict.get('event_type', 'workshop')}",
        f"Event date: {date_str}",
        f"Location: {event_dict.get('event_location') or 'Not provided'}",
        f"Organiser: {event_dict.get('organiser') or 'Not provided'}",
        f"Actual attendance: {attended}",
    ]
    pct: Optional[str] = None
    if registered is not None:
        lines.append(f"Registered participants: {registered}")
        if registered > 0 and attended <= registered:
            pct = f"{(attended / registered) * 100:.1f}"
            lines.append(f"Attendance rate: {attended}/{registered} = {pct}%")
        elif attended > registered:
            lines.append(
                f"Walk-in note: Actual attendance ({attended}) exceeds registered participants ({registered}) by {attended - registered}."
            )
    else:
        lines.append("Registered participants: Not provided")
    return pct, "\n".join(lines)


def detect_source_conflicts(event_dict: dict) -> List[str]:
    """Detect deterministic date and headcount contradictions between form fields and free text."""
    conflicts: List[str] = []
    event_date = str(event_dict.get("event_date") or "").strip()
    end_date = str(event_dict.get("end_date") or event_date).strip()
    attended = event_dict.get("actual_attendance")

    combined_text_parts = [
        str(event_dict.get("supporting_notes") or ""),
        str(event_dict.get("observations") or ""),
        str(event_dict.get("discussions") or ""),
        str(event_dict.get("additional_details") or ""),
        " ".join(event_dict.get("feedback") or []),
    ]
    for src in event_dict.get("uploaded_sources") or []:
        if isinstance(src, dict):
            combined_text_parts.append(str(src.get("extracted_summary") or ""))
    combined_text = " ".join(combined_text_parts)

    if event_date:
        for d in extract_dates(combined_text):
            if d < event_date or d > end_date:
                conflicts.append(
                    f"Date conflict: Event record states {event_date}"
                    + (f" to {end_date}" if end_date != event_date else "")
                    + f", while supporting text mentions {d}."
                )

    if attended is not None:
        for m in re.finditer(
            r"\b(\d+)\s+(?:participants|people|attendees|students|delegates)\s+"
            r"(?:signed in|attended|were present|came|checked in)\b",
            combined_text,
            re.IGNORECASE,
        ):
            num = int(m.group(1))
            if num != attended:
                conflicts.append(
                    f"Headcount conflict: Event record states {attended} attendees, "
                    f"while supporting text mentions {num}."
                )

    registered = event_dict.get("registered_participants")
    if registered is not None and attended is not None and attended > registered:
        conflicts.append(
            f"Attendance vs registration note: Actual attendance ({attended}) is higher than "
            f"registered participants ({registered}), indicating walk-ins or unrecorded registrations."
        )

    return conflicts


def compute_missing_warnings(event_dict: dict) -> List[str]:
    warnings: List[str] = []
    if not event_dict.get("event_location"):
        warnings.append("Event location not provided.")
    if not event_dict.get("organiser"):
        warnings.append("Organising department or organisation not provided.")
    if event_dict.get("registered_participants") is None:
        warnings.append("Registered participant count not provided; attendance rate percentage omitted.")
    if not event_dict.get("objectives"):
        warnings.append("No event objectives provided.")
    if not event_dict.get("activities"):
        warnings.append("No activities conducted provided.")
    if not event_dict.get("feedback"):
        warnings.append("Participant feedback not provided.")
    if not event_dict.get("outcomes"):
        warnings.append("Observed outcomes not provided.")
    if not event_dict.get("supporting_notes") and not event_dict.get("observations"):
        warnings.append("No supporting notes or observations provided.")
    return warnings


def build_source_text(event_dict: dict) -> str:
    """Build numbered [S#] source lines for traceable grounding."""
    lines: List[str] = []

    def add(label: str, value):
        if value is not None and str(value).strip() != "":
            lines.append(f"[S{len(lines) + 1}] {label}: {value}")

    add("Event Name", event_dict.get("event_name"))
    add("Event Type", event_dict.get("event_type"))
    date_val = event_dict.get("event_date", "")
    if event_dict.get("end_date"):
        date_val = f"{date_val} to {event_dict.get('end_date')}"
    add("Event Date", date_val)
    add("Location", event_dict.get("event_location"))
    add("Organiser", event_dict.get("organiser"))
    add("Registered Participants", event_dict.get("registered_participants"))
    add("Actual Attendance", event_dict.get("actual_attendance"))

    for obj in event_dict.get("objectives") or []:
        add("Objective", obj)
    for act in normalize_activities(event_dict.get("activities") or []):
        desc = f" — {act['description']}" if act.get("description") else ""
        dur = f" ({act['duration']})" if act.get("duration") else ""
        notes = f" [Notes: {act['notes']}]" if act.get("notes") else ""
        add("Activity", f"{act['name']}{dur}{desc}{notes}")
    if event_dict.get("supporting_notes"):
        add("Supporting Notes", event_dict.get("supporting_notes"))
    if event_dict.get("observations"):
        add("Observations", event_dict.get("observations"))
    if event_dict.get("discussions"):
        add("Important Discussions", event_dict.get("discussions"))
    if event_dict.get("additional_details"):
        add("Additional Details", event_dict.get("additional_details"))
    for fb in event_dict.get("feedback") or []:
        add("Feedback", fb)
    for out in event_dict.get("outcomes") or []:
        add("Outcome", out)
    for src in event_dict.get("uploaded_sources") or []:
        if isinstance(src, dict) and src.get("extracted_summary"):
            add(f"Uploaded File ({src.get('filename', 'source')})", src["extracted_summary"])

    return "\n".join(lines)


def extract_report_body(raw_output: str) -> str:
    """If P3 includes ---REPORT--- / ---CHECKLIST--- markers, isolate the report body."""
    if "---REPORT---" in raw_output:
        body = raw_output.split("---REPORT---", 1)[1]
        if "---CHECKLIST---" in body:
            body = body.split("---CHECKLIST---", 1)[0]
        return body.strip()
    return raw_output.strip()


def extract_numbers(text: str) -> List[str]:
    cleaned = re.sub(r"\[S[\d,\sS]*\]", " ", text)
    cleaned = re.sub(r"\[DEMO MODE[^\]]*\]", " ", cleaned)
    cleaned = re.sub(r"\bPrompt\s+P?\d+\b", " ", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"^\s*\d+[.)]\s", " ", cleaned, flags=re.MULTILINE)
    return re.findall(r"\d+(?:\.\d+)?", cleaned)


def parse_markdown_sections(markdown_text: str) -> Dict[str, str]:
    """Parse markdown headings into a clean dictionary keyed by canonical section names."""
    body = extract_report_body(markdown_text)
    sections: Dict[str, str] = {}
    current_key = "Report Title"
    buffer: List[str] = []

    for line in body.splitlines():
        h1 = re.match(r"^#\s+(.+)$", line)
        h2 = re.match(r"^##\s+(.+)$", line)
        if h1 and "Report Title" not in sections and not buffer:
            sections["Report Title"] = h1.group(1).strip()
            continue
        if h2:
            if buffer:
                sections[current_key] = "\n".join(buffer).strip()
                buffer = []
            raw_heading = h2.group(1).strip()
            matched = raw_heading
            for canonical in MANDATORY_SECTIONS:
                if canonical.lower() in raw_heading.lower() or raw_heading.lower() in canonical.lower():
                    matched = canonical
                    break
            current_key = matched
        else:
            buffer.append(line)

    if buffer:
        sections[current_key] = "\n".join(buffer).strip()

    return sections
