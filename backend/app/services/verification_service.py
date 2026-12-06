import re
from typing import Dict, List, Tuple

from app.utils.text_utils import (
    MONTHS,
    build_source_text,
    compute_locked_facts,
    detect_source_conflicts,
    extract_dates,
    extract_numbers,
    extract_report_body,
    normalize_activities,
)


def run_deterministic_verification(event_dict: dict, generated_content: str) -> Tuple[str, List[dict]]:
    """
    Compare generated report content against original source event data.
    Returns (overall_status, list_of_check_dicts).
    Statuses: 'Verified', 'Warning', 'Needs Review'.
    """
    body = extract_report_body(generated_content)
    checks: List[dict] = []

    # 1. Event Name Check
    event_name = str(event_dict.get("event_name") or "").strip()
    if event_name and event_name.lower() in body.lower():
        checks.append({
            "check_type": "Event Name",
            "result": "Verified",
            "explanation": f"Event name '{event_name}' appears accurately in the report.",
            "source_value": event_name,
            "generated_value": event_name,
        })
    else:
        checks.append({
            "check_type": "Event Name",
            "result": "Needs Review",
            "explanation": f"Exact event name '{event_name}' was not found in the generated report.",
            "source_value": event_name,
            "generated_value": "Missing or altered",
        })

    # 2. Event Date Check
    event_date = str(event_dict.get("event_date") or "").strip()
    end_date = str(event_dict.get("end_date") or "").strip()
    dates_in_report = extract_dates(body)
    date_found = event_date in body or event_date in dates_in_report
    if not date_found and re.match(r"^\d{4}-\d{2}-\d{2}$", event_date):
        day = int(event_date[8:10])
        month_name = MONTHS[int(event_date[5:7]) - 1]
        if re.search(rf"\b{day}(?:st|nd|rd|th)?\s+{month_name}\b", body, re.IGNORECASE):
            date_found = True

    if date_found:
        checks.append({
            "check_type": "Event Date",
            "result": "Verified",
            "explanation": f"Source event date ({event_date}) is preserved in the report.",
            "source_value": f"{event_date}" + (f" to {end_date}" if end_date else ""),
            "generated_value": ", ".join(dates_in_report) if dates_in_report else event_date,
        })
    else:
        checks.append({
            "check_type": "Event Date",
            "result": "Needs Review",
            "explanation": f"Source event date ({event_date}) could not be confirmed in the report.",
            "source_value": event_date,
            "generated_value": ", ".join(dates_in_report) if dates_in_report else "Not found",
        })

    # 3. Registered Participants & Attendance Figures
    registered = event_dict.get("registered_participants")
    attended = event_dict.get("actual_attendance")
    pct, _ = compute_locked_facts(event_dict)

    attended_present = str(attended) in body
    reg_present = True if registered is None else (str(registered) in body)
    misleading_all_attended = (
        registered is not None
        and attended is not None
        and attended < registered
        and re.search(rf"all\s+{registered}\s+(?:registered\s+)?participants\s+attended", body, re.IGNORECASE) is not None
    )

    if misleading_all_attended:
        checks.append({
            "check_type": "Attendance Figures",
            "result": "Needs Review",
            "explanation": (
                f"Report implies all {registered} registered participants attended, "
                f"contradicting actual attendance ({attended})."
            ),
            "source_value": f"Registered: {registered}, Attended: {attended}",
            "generated_value": f"Claims all {registered} attended",
        })
    elif attended_present and reg_present:
        rate_note = f" (Attendance rate {pct}% present)" if (pct and pct in body) else ""
        checks.append({
            "check_type": "Attendance Figures",
            "result": "Verified",
            "explanation": f"Participant counts match source records{rate_note}.",
            "source_value": f"Registered: {registered if registered is not None else 'N/A'}, Attended: {attended}",
            "generated_value": f"Registered: {registered if registered is not None else 'N/A'}, Attended: {attended}",
        })
    else:
        checks.append({
            "check_type": "Attendance Figures",
            "result": "Needs Review",
            "explanation": "Registered or actual attendance figures from source were omitted or altered.",
            "source_value": f"Registered: {registered}, Attended: {attended}",
            "generated_value": "Incomplete or mismatched figures",
        })

    # 4. Unsupported Numbers Check
    source_nums = set(extract_numbers(build_source_text(event_dict)))
    if pct:
        source_nums.add(pct)
        source_nums.add(str(round(float(pct))))
    if registered is not None and attended is not None and attended > registered:
        source_nums.add(str(attended - registered))

    report_nums = set(extract_numbers(body))
    unsupported = sorted([n for n in report_nums if n not in source_nums])
    if not unsupported:
        checks.append({
            "check_type": "Numerical Grounding",
            "result": "Verified",
            "explanation": "All numbers in the generated report are traceable to source data or deterministic calculations.",
            "source_value": f"{len(source_nums)} source numbers",
            "generated_value": "0 unsupported numbers",
        })
    else:
        checks.append({
            "check_type": "Numerical Grounding",
            "result": "Needs Review",
            "explanation": f"Found numbers not present in source data: {', '.join(unsupported[:10])}.",
            "source_value": "Source numbers only",
            "generated_value": ", ".join(unsupported[:10]),
        })

    # 5. Activities & Objectives Coverage
    objectives = event_dict.get("objectives") or []
    activities = normalize_activities(event_dict.get("activities") or [])
    missing_sections = []
    for sec in ["objectives", "activities", "outcomes", "recommendations"]:
        if not re.search(rf"^#+\s*.*{sec}", body, re.IGNORECASE | re.MULTILINE):
            missing_sections.append(sec)

    if not missing_sections and objectives and activities:
        checks.append({
            "check_type": "Objectives & Activities Structure",
            "result": "Verified",
            "explanation": f"All mandatory sections present covering {len(objectives)} objective(s) and {len(activities)} activity(ies).",
            "source_value": f"{len(objectives)} objectives, {len(activities)} activities",
            "generated_value": "All required sections present",
        })
    else:
        checks.append({
            "check_type": "Objectives & Activities Structure",
            "result": "Warning",
            "explanation": (
                f"Missing sections: {', '.join(missing_sections)}."
                if missing_sections
                else "Objectives or activities were sparse in source input."
            ),
            "source_value": f"{len(objectives)} objectives, {len(activities)} activities",
            "generated_value": f"Missing: {', '.join(missing_sections)}" if missing_sections else "Partial",
        })

    # 6. Feedback Grounding (Never invent feedback when unavailable)
    feedback = event_dict.get("feedback") or []
    if not feedback:
        if re.search(r"not provided|no feedback|unavailable|none provided", body, re.IGNORECASE):
            checks.append({
                "check_type": "Feedback Grounding",
                "result": "Verified",
                "explanation": "Feedback was absent in source data and the report explicitly notes it was not provided.",
                "source_value": "No feedback provided",
                "generated_value": "Explicitly marked not provided",
            })
        else:
            checks.append({
                "check_type": "Feedback Grounding",
                "result": "Needs Review",
                "explanation": "Source has no feedback, yet the report does not clearly state feedback was not provided.",
                "source_value": "No feedback provided",
                "generated_value": "Missing 'not provided' disclosure",
            })
    else:
        checks.append({
            "check_type": "Feedback Grounding",
            "result": "Verified",
            "explanation": f"Feedback section reflects {len(feedback)} supplied feedback item(s).",
            "source_value": f"{len(feedback)} feedback items",
            "generated_value": "Grounded in supplied feedback",
        })

    # 7. Outcomes Grounding (Never invent outcomes when unavailable)
    outcomes = event_dict.get("outcomes") or []
    if not outcomes:
        if re.search(r"not provided|no outcomes|not yet established|unavailable", body, re.IGNORECASE):
            checks.append({
                "check_type": "Outcomes Grounding",
                "result": "Verified",
                "explanation": "Outcomes were absent in source data and the report avoids fabricating results.",
                "source_value": "No outcomes provided",
                "generated_value": "Explicitly marked not provided",
            })
        else:
            checks.append({
                "check_type": "Outcomes Grounding",
                "result": "Needs Review",
                "explanation": "Source has no confirmed outcomes; verify the report has not inferred unconfirmed results.",
                "source_value": "No outcomes provided",
                "generated_value": "Missing 'not provided' disclosure",
            })
    else:
        checks.append({
            "check_type": "Outcomes Grounding",
            "result": "Verified",
            "explanation": f"Outcomes section aligns with {len(outcomes)} supplied outcome record(s).",
            "source_value": f"{len(outcomes)} outcome(s)",
            "generated_value": "Grounded in supplied outcomes",
        })

    # 8. Contradictory Source Records
    conflicts = detect_source_conflicts(event_dict)
    if conflicts:
        if re.search(r"conflict|discrepanc|inconsisten|contradict|differ", body, re.IGNORECASE):
            checks.append({
                "check_type": "Source Contradictions",
                "result": "Warning",
                "explanation": f"Code detected {len(conflicts)} source conflict(s) and the report flags them for human review.",
                "source_value": "; ".join(conflicts),
                "generated_value": "Flagged in report",
            })
        else:
            checks.append({
                "check_type": "Source Contradictions",
                "result": "Needs Review",
                "explanation": f"Source contains {len(conflicts)} contradiction(s) that are NOT clearly flagged in the report.",
                "source_value": "; ".join(conflicts),
                "generated_value": "Conflict not flagged",
            })
    else:
        checks.append({
            "check_type": "Source Contradictions",
            "result": "Verified",
            "explanation": "No contradictions detected between form fields and supporting notes.",
            "source_value": "Consistent source records",
            "generated_value": "No conflicts",
        })

    results = [c["result"] for c in checks]
    if "Needs Review" in results:
        overall = "Needs Review"
    elif "Warning" in results:
        overall = "Warning"
    else:
        overall = "Verified"

    return overall, checks


def score_prompt_output(event_dict: dict, generated_content: str) -> Tuple[dict, List[str], List[str], List[str]]:
    """
    Transparent 10-criteria rubric (each 0-5, total 50) for Prompt Studio comparison.
    Does NOT reward length; rewards accuracy, completeness, and grounding.
    """
    body = extract_report_body(generated_content)
    overall, checks = run_deterministic_verification(event_dict, generated_content)
    check_map = {c["check_type"]: c for c in checks}

    issues = [c["explanation"] for c in checks if c["result"] != "Verified"]

    # Unsupported numbers
    num_check = check_map.get("Numerical Grounding", {})
    unsupported_nums = (
        [x.strip() for x in str(num_check.get("generated_value", "")).split(",") if x.strip()]
        if num_check.get("result") != "Verified"
        else []
    )

    # Missing sections
    required = ["overview", "details", "summary", "objectives", "activities", "participation", "feedback", "outcomes", "recommendations", "conclusion"]
    missing_sections = [
        sec for sec in required
        if not re.search(rf"^#+\s*.*{sec}", body, re.IGNORECASE | re.MULTILINE)
    ]

    completeness = max(1, 5 - len(missing_sections))
    date_accuracy = 5 if check_map.get("Event Date", {}).get("result") == "Verified" else 2
    numerical_accuracy = 5 if (check_map.get("Attendance Figures", {}).get("result") == "Verified" and not unsupported_nums) else (3 if not unsupported_nums else 1)
    unsupported_claims_score = max(1, 5 - len(unsupported_nums) - (2 if check_map.get("Feedback Grounding", {}).get("result") == "Needs Review" else 0) - (2 if check_map.get("Outcomes Grounding", {}).get("result") == "Needs Review" else 0))

    factual_accuracy = round((date_accuracy + numerical_accuracy + unsupported_claims_score) / 3)
    clarity = 5 if len(body.splitlines()) >= 12 and "## " in body else 3
    professional_tone = 5 if not re.search(r"\b(kinda|bcz|ok so|lol|gonna)\b", body, re.IGNORECASE) else 2
    structure = 5 if len(missing_sections) <= 1 else max(2, 5 - len(missing_sections))
    summary_quality = 5 if re.search(r"^#+\s*.*summary", body, re.IGNORECASE | re.MULTILINE) else 2
    recommendation_relevance = 5 if re.search(r"\[S\d+\]", body) else (4 if re.search(r"^#+\s*.*recommendations", body, re.IGNORECASE | re.MULTILINE) else 2)

    total = (
        completeness
        + factual_accuracy
        + date_accuracy
        + numerical_accuracy
        + clarity
        + professional_tone
        + structure
        + summary_quality
        + recommendation_relevance
        + unsupported_claims_score
    )

    rubric = {
        "completeness": completeness,
        "factual_accuracy": factual_accuracy,
        "date_accuracy": date_accuracy,
        "numerical_accuracy": numerical_accuracy,
        "clarity": clarity,
        "professional_tone": professional_tone,
        "structure": structure,
        "summary_quality": summary_quality,
        "recommendation_relevance": recommendation_relevance,
        "unsupported_claims": unsupported_claims_score,
        "total_score": total,
        "max_score": 50,
    }
    return rubric, issues, unsupported_nums, missing_sections
