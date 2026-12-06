from typing import List, Optional
from app.services.verification_service import run_deterministic_verification

SAMPLE_REPORTS: List[dict] = [
    {
        "id": "sample-1",
        "is_demonstration": True,
        "demonstration_notice": "Synthetic Demonstration Data — Sample 1",
        "title": "Web Development Training Workshop",
        "selected_prompt_id": "p2",
        "selected_prompt_name": "Prompt 02 — The Editor",
        "original_input": (
            "Event: Web Development Training Workshop | Type: Workshop | Date: 2026-11-15 | "
            "Location: Hall B | Organiser: Department of Computer Science | Registered: 40 | Attended: 35.\n"
            "Objectives: Introduce HTML, CSS, and JavaScript basics; Enable students to build a simple web page.\n"
            "Activities: Introduction (30 mins), HTML & CSS session by Rahul Mehta, Live build demo, Q&A round.\n"
            "Notes: Rahul started 15 minutes late. The live demo held attention. Projector failed for 10 minutes during CSS.\n"
            "Feedback: Loved the live demo; Too fast in the CSS part; Wanted more practice time; Great speaker; Handouts would help.\n"
            "Outcomes: 32 students completed the practice page."
        ),
        "structured_data": {
            "event_name": "Web Development Training Workshop",
            "event_type": "workshop",
            "event_date": "2026-11-15",
            "event_location": "Hall B",
            "organiser": "Department of Computer Science",
            "registered_participants": 40,
            "actual_attendance": 35,
            "objectives": [
                "Introduce HTML, CSS, and JavaScript basics",
                "Enable students to build a simple web page",
            ],
            "activities": [
                {"name": "Introduction", "duration": "30 minutes", "description": "Welcome and workshop overview"},
                {"name": "HTML & CSS Session", "duration": "60 minutes", "description": "Led by Rahul Mehta"},
                {"name": "Live Build Demonstration", "duration": "45 minutes", "description": "Interactive page build"},
                {"name": "Question and Answer Round", "duration": "20 minutes", "description": "Open student Q&A"},
            ],
            "supporting_notes": "Rahul started 15 minutes late. The live demo held attention. The projector failed for 10 minutes during the CSS part.",
            "feedback": [
                "Loved the live demo",
                "Too fast in the CSS part",
                "Wanted more practice time",
                "Great speaker",
                "Handouts would help",
            ],
            "outcomes": ["32 students completed the practice page"],
        },
        "generated_report": """# Web Development Training Workshop — Event Report

## Event Overview
The Web Development Training Workshop was conducted on 2026-11-15 in Hall B by the Department of Computer Science to introduce foundational web technologies to participating students.

## Event Details
- **Event Name:** Web Development Training Workshop
- **Event Type:** Workshop
- **Date:** 2026-11-15
- **Location:** Hall B
- **Organiser:** Department of Computer Science

## Executive Summary
On 2026-11-15, the Department of Computer Science hosted the Web Development Training Workshop at Hall B. Of the 40 registered participants, 35 attended (87.5%). Despite a 15-minute delayed start and a 10-minute projector outage during the CSS segment, 32 students completed the practice web page.

## Objectives
- Introduce HTML, CSS, and JavaScript basics
- Enable students to build a simple web page

## Activities Conducted
- **Introduction** (30 minutes): Welcome and workshop overview.
- **HTML & CSS Session** (60 minutes): Led by Rahul Mehta; experienced a 10-minute projector interruption.
- **Live Build Demonstration** (45 minutes): Interactive page build that maintained strong participant engagement.
- **Question and Answer Round** (20 minutes): Open student Q&A.

## Participation and Attendance
Of the 40 registered participants, 35 attended the workshop, representing an attendance rate of 87.5%.

## Feedback Summary
Participants praised the speaker and the live build demonstration. Constructive feedback noted that the CSS segment moved too quickly and recommended providing printed or digital handouts alongside additional hands-on practice time.

## Outcomes
- 32 students completed the practice page.

## Recommendations
- Allocate additional hands-on practice time and moderate pacing during the CSS module [S9, S12].
- Prepare reference handouts ahead of future technical workshops [S15].
- Conduct pre-session AV checks in Hall B to prevent projector interruptions [S10].

## Conclusion
The Web Development Training Workshop met its core instructional objectives with 32 participants completing the practical exercise. Human review is recommended prior to official archival.

## Data Conflicts and Missing Information
- No source contradictions detected. All core fields provided.""",
    },
    {
        "id": "sample-2",
        "is_demonstration": True,
        "demonstration_notice": "Synthetic Demonstration Data — Sample 2",
        "title": "Professional Development Seminar",
        "selected_prompt_id": "p3",
        "selected_prompt_name": "Prompt 03 — The Verified",
        "original_input": (
            "Event: Professional Development Seminar | Type: Seminar | Date: 2026-10-08 | "
            "Location: Seminar Room 2 | Organiser: Academic Quality Cell | Registered: 25 | Attended: 21.\n"
            "Objectives: Explain outcome-based assessment; Discuss a common evaluation rubric for the department.\n"
            "Activities: Keynote by Dr Iyer (45 mins); Panel discussion (40 mins); Open discussion on rubrics (55 mins).\n"
            "Notes: Discussion on rubrics ran over by about 40 minutes. Dr Iyer noted adopting a common rubric looked likely, "
            "though no formal approval was passed. Several faculty requested a follow-up session.\n"
            "Feedback: Not collected.\n"
            "Outcomes: No formal policy outcomes finalised yet."
        ),
        "structured_data": {
            "event_name": "Professional Development Seminar",
            "event_type": "seminar",
            "event_date": "2026-10-08",
            "event_location": "Seminar Room 2",
            "organiser": "Academic Quality Cell",
            "registered_participants": 25,
            "actual_attendance": 21,
            "objectives": [
                "Explain outcome-based assessment",
                "Discuss a common evaluation rubric for the department",
            ],
            "activities": [
                {"name": "Keynote by Dr Iyer", "duration": "45 minutes", "description": "Foundations of outcome-based assessment"},
                {"name": "Panel Discussion", "duration": "40 minutes", "description": "Departmental perspectives on assessment"},
                {"name": "Open Discussion on Rubrics", "duration": "55 minutes", "description": "Extended by approximately 40 minutes"},
            ],
            "supporting_notes": "Discussion on rubrics ran over by about 40 minutes. Dr Iyer noted adopting a common rubric looked likely, though nothing has been formally approved yet. Several faculty asked for a follow-up session.",
            "feedback": [],
            "outcomes": [],
        },
        "generated_report": """# Professional Development Seminar — Event Report

## Event Overview
The Professional Development Seminar was held on 2026-10-08 in Seminar Room 2, organised by the Academic Quality Cell to examine outcome-based assessment and departmental rubric alignment.

## Event Details
- **Event Name:** Professional Development Seminar (FACT) [S1]
- **Event Type:** Seminar (FACT) [S2]
- **Date:** 2026-10-08 (FACT) [S3]
- **Location:** Seminar Room 2 (FACT) [S4]
- **Organiser:** Academic Quality Cell (FACT) [S5]

## Executive Summary
On 2026-10-08, the Academic Quality Cell convened the Professional Development Seminar in Seminar Room 2. Of the 25 registered participants, 21 attended (84.0%). While faculty engaged in an extended rubric discussion, no formal rubric approval was finalised and structured participant feedback was not provided.

## Objectives
- Explain outcome-based assessment [S8]
- Discuss a common evaluation rubric for the department [S9]

## Activities Conducted
- **Keynote by Dr Iyer** (45 minutes): Foundations of outcome-based assessment [S10]
- **Panel Discussion** (40 minutes): Departmental perspectives on assessment [S11]
- **Open Discussion on Rubrics** (55 minutes): Ran over by approximately 40 minutes [S12, S13]

## Participation and Attendance
Of the 25 registered participants, 21 attended the seminar, representing an attendance rate of 84.0% (FACT) [S6, S7].

## Feedback Summary
Feedback was not provided in the source data (FACT).

## Outcomes
Outcomes were not provided in the source data; no formal rubric approval has been passed yet (FACT) [S13].

## Recommendations
- Schedule a dedicated follow-up session on departmental rubrics as requested by several faculty members [S13].
- Collect structured participant feedback in future seminars to inform follow-up planning [S13].

## Conclusion
The Professional Development Seminar facilitated substantive faculty dialogue on outcome-based assessment. Formal outcomes remain pending institutional approval.

## Data Conflicts and Missing Information
- Participant feedback: Not provided.
- Formal outcomes: Not provided (rubric adoption not yet approved).""",
    },
]


def get_all_samples() -> List[dict]:
    enriched = []
    for sample in SAMPLE_REPORTS:
        overall, checks = run_deterministic_verification(sample["structured_data"], sample["generated_report"])
        enriched.append({
            **sample,
            "verification_status": overall,
            "verification_checks": checks,
            "final_report": sample["generated_report"],
        })
    return enriched


def get_sample_by_id(sample_id: str) -> Optional[dict]:
    for item in get_all_samples():
        if item["id"] == sample_id:
            return item
    return None
