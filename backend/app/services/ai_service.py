import httpx
from typing import Tuple

from app.config import GEMINI_API_KEY, GEMINI_MODEL
from app.utils.text_utils import (
    compute_locked_facts,
    compute_missing_warnings,
    detect_source_conflicts,
    normalize_activities,
)


def is_ai_configured() -> bool:
    return bool(GEMINI_API_KEY and GEMINI_MODEL)


def _generate_demo_report(event_dict: dict, prompt_id: str) -> str:
    """
    Clearly-labelled deterministic demo fallback used ONLY when no external AI API key is configured.
    Never invents facts, feedback, or outcomes.
    """
    name = event_dict.get("event_name", "Untitled Event")
    event_type = event_dict.get("event_type", "event")
    event_date = event_dict.get("event_date", "Not provided")
    end_date = event_dict.get("end_date")
    date_display = f"{event_date} to {end_date}" if end_date else event_date
    location = event_dict.get("event_location") or "Not provided"
    organiser = event_dict.get("organiser") or "Not provided"
    registered = event_dict.get("registered_participants")
    attended = event_dict.get("actual_attendance", 0)
    pct, _ = compute_locked_facts(event_dict)
    conflicts = detect_source_conflicts(event_dict)
    missing = compute_missing_warnings(event_dict)

    objectives = event_dict.get("objectives") or []
    activities = normalize_activities(event_dict.get("activities") or [])
    feedback = event_dict.get("feedback") or []
    outcomes = event_dict.get("outcomes") or []
    notes = event_dict.get("supporting_notes") or ""

    obj_md = "\n".join(f"- {o}" for o in objectives) if objectives else "- Not provided in source data."
    act_md = (
        "\n".join(
            f"- **{a['name']}**"
            + (f" ({a['duration']})" if a.get("duration") else "")
            + (f": {a['description']}" if a.get("description") else "")
            for a in activities
        )
        if activities
        else "- Not provided in source data."
    )
    fb_md = "\n".join(f"- {f}" for f in feedback) if feedback else "Feedback was not provided in the source data."
    out_md = "\n".join(f"- {o}" for o in outcomes) if outcomes else "Outcomes were not provided in the source data."

    if registered is not None:
        if pct:
            part_text = f"Of the {registered} registered participants, {attended} attended the {event_type}, representing an attendance rate of {pct}%."
        else:
            part_text = f"{registered} participants were registered and {attended} attended the {event_type} (including walk-ins)."
    else:
        part_text = f"{attended} participants attended the {event_type}. Registered participant count was not provided."

    conflict_md = "\n".join(f"- {c}" for c in conflicts) if conflicts else "- No source contradictions detected."
    missing_md = "\n".join(f"- {m}" for m in missing) if missing else "- All core fields provided."

    body = f"""# {name} — Event Report

> **[DEMO MODE — No External AI API Key Configured | Prompt {prompt_id.upper()}]**

## Event Overview
{name} was a {event_type} organised by {organiser} on {date_display} at {location}.

## Event Details
- **Event Name:** {name}
- **Event Type:** {event_type}
- **Date:** {date_display}
- **Location:** {location}
- **Organiser:** {organiser}

## Executive Summary
On {date_display}, {organiser} conducted {name} at {location}. {part_text} {notes[:180] if notes else 'Supporting notes were limited.'}

## Objectives
{obj_md}

## Activities Conducted
{act_md}

## Participation and Attendance
{part_text}

## Feedback Summary
{fb_md}

## Outcomes
{out_md}

## Recommendations
- Review documented feedback and session notes before scheduling follow-up sessions.
- Ensure all missing event records listed below are confirmed prior to official publication.

## Conclusion
This structured summary reflects only the supplied source records for {name} on {date_display}. Human review is required before official publication.

## Data Conflicts and Missing Information
**Conflicts:**
{conflict_md}

**Missing Information:**
{missing_md}
"""
    if prompt_id == "p3":
        return f"---REPORT---\n{body}\n---CHECKLIST---\n- Dates unchanged: yes\n- Numbers unchanged: yes\n"
    return body


async def generate_text(rendered_prompt: str, event_dict: dict, prompt_id: str) -> Tuple[str, str]:
    """
    Generate report content using the configured Gemini API.
    Returns (generated_text, generation_mode) where generation_mode is 'ai' or 'demo'.
    """
    if not GEMINI_API_KEY:
        return _generate_demo_report(event_dict, prompt_id), "demo"

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"
    headers = {
        "Content-Type": "application/json",
        "x-goog-api-key": GEMINI_API_KEY,
    }
    payload = {
        "contents": [{"parts": [{"text": rendered_prompt}]}],
        "generationConfig": {"temperature": 0.2, "topP": 0.9},
    }

    last_error = None
    async with httpx.AsyncClient(timeout=90.0) as client:
        for _ in range(2):
            try:
                resp = await client.post(url, headers=headers, json=payload)
                if resp.status_code != 200:
                    last_error = f"AI provider returned HTTP {resp.status_code}: {resp.text[:200]}"
                    continue
                data = resp.json()
                parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
                text = "".join(p.get("text", "") for p in parts).strip()
                if not text:
                    last_error = "AI provider returned an empty response."
                    continue
                return text, "ai"
            except httpx.TimeoutException:
                last_error = "AI provider request timed out."
            except Exception as exc:
                last_error = f"AI provider error: {exc}"

    raise RuntimeError(last_error or "AI generation failed.")
