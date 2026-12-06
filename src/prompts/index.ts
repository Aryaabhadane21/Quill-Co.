import { EventRecord, conflicts, lockedFacts, sourceText } from '../core/pipeline'
export type PromptId = 'p1' | 'p2' | 'p3'
export const PROMPT_VERSION = 'v2'

const SECTIONS = `Use exactly these H2 headings, in this order:
## Executive Summary (3 to 4 sentences: what, when, who, result)
## Event Details
## Objectives (intended purposes only, never results)
## Activities (chronological)
## Participation (registered, attended, rate: copy from LOCKED FACTS)
## Feedback Summary (themes from supplied feedback only; no invented quotes)
## Outcomes (only results evidenced in the source)
## Recommendations (3 to 5; each ends with the source tag it rests on, e.g. [S9])
## Data Conflicts and Information Not Provided`

/** P1: baseline, zero-shot, raw inputs, no code help. Kept deliberately simple. */
export function p1(e: EventRecord) {
  return `You are writing a report for an organisation.
Task: Write a professional event report from the information below.
Sections: Title, Event Details, Objectives, Activities, Outcomes, Recommendations.
Style: formal, clear, concise. Output as Markdown.
Restriction: do not invent information.

EVENT INFORMATION:
${JSON.stringify(e, null, 2)}`
}

/** P2: role-based, detailed, hard rules, locked facts, one fictional style example. */
export function p2(e: EventRecord) {
  const c = conflicts(e)
  return `ROLE: Senior documentation specialist who writes formal institutional reports.
CONTEXT: The report goes to management and is filed as an official record.

HARD RULES
1. Use ONLY SOURCE DATA and LOCKED FACTS. Nothing else is true for this task.
2. Copy every date and number exactly. Never estimate, re-round or add a number.
3. If an item is absent, write "Not provided" and list it in the last section.
4. Objectives are what the event set out to do. Outcomes are what the evidence shows happened. Never mix them.
5. Never resolve a source conflict. State both values under "Data Conflicts".
6. Every recommendation cites the [S#] line it rests on. No source line means no recommendation. General advice is allowed only if labelled "General suggestion".
7. Do not invent names, quotes, events, causes or praise.
TONE: formal, third person, past tense, British spelling.

SECTIONS
${SECTIONS}

STYLE EXAMPLE (fictional; copy the tone only, never the facts):
"Participants responded positively to the demonstration, although some found the pace fast [S7]."

OUTPUT: Markdown only, starting with a # title line.

LOCKED FACTS (computed by code):
${lockedFacts(e).text}

SOURCE CONFLICTS DETECTED BY CODE:
${c.length ? c.join('\n') : 'None'}

SOURCE DATA:
${sourceText(e)}`
}

/** P3: source-grounded, three passes, FACT/INTERPRETATION tags, self-check. Code re-checks anyway. */
export function p3(e: EventRecord) {
  const c = conflicts(e)
  return `You will work in three passes using ONLY the SOURCE DATA and LOCKED FACTS. Output in this exact order.

PASS 1 EXTRACT: a Markdown table with columns Field | Value | Source tag. Fields: event name, date, location, registered, attended, objectives, activities, feedback items, outcomes, observations. Write NOT PROVIDED if absent. Copy dates and numbers exactly.

PASS 2 AUDIT: bullet list of (a) missing fields, (b) contradictions between sources, quoting both values. Do not resolve contradictions. Known code-detected conflicts:
${c.length ? c.join('\n') : 'None'}

Then print the line ---REPORT--- and write the report using only Pass 1 facts.
${SECTIONS}
Tag each sentence in Event Details, Participation, Feedback Summary and Outcomes with (FACT) if it is stated in the source, or (INTERPRETATION) if inferred. Never put an INTERPRETATION in Outcomes. Label each recommendation RECOMMENDATION and end it with its [S#] tag.

Then print the line ---CHECKLIST--- and answer yes or no with one line of evidence each: dates unchanged; numbers unchanged; no invented names or events; objectives not mixed with outcomes; conflicts flagged; missing fields listed.

LOCKED FACTS (computed by code; copy exactly):
${lockedFacts(e).text}

SOURCE DATA:
${sourceText(e)}`
}
export const PROMPTS = { p1, p2, p3 }
