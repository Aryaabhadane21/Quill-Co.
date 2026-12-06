export interface EventRecord {
  id: string; name: string; type: 'workshop' | 'training' | 'seminar' | 'other'
  date: string; endDate?: string; location?: string; organiser?: string
  registered?: number; attended: number
  objectives: string[]; activities: string[]
  notes?: string; feedback?: string[]; outcomes?: string[]
}
const MON = ['january','february','march','april','may','june','july','august','september','october','november','december']
const pad = (n: number) => String(n).padStart(2, '0')

/** Every date found in free text, as ISO strings. */
export function datesIn(s: string): string[] {
  const out: string[] = []
  for (const m of s.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) out.push(m[0])
  for (const m of s.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{4})\b/gi))
    out.push(`${m[3]}-${pad(MON.indexOf(m[2].toLowerCase()) + 1)}-${pad(+m[1])}`)
  return out
}

/** Step 2: validation. Errors block generation; warnings do not. */
export function validate(e: EventRecord) {
  const errors: string[] = [], warnings: string[] = []
  if (!e.name?.trim()) errors.push('event_name is empty')
  if (Number.isNaN(Date.parse(e.date))) errors.push('event_date is not a valid date')
  if (!(e.attended >= 0)) errors.push('attended must be 0 or more')
  if (e.registered !== undefined && e.registered < 0) errors.push('registered must be 0 or more')
  if (!e.objectives?.length) errors.push('at least one objective is required')
  if (!e.activities?.length) errors.push('at least one activity is required')
  if (e.registered === undefined) warnings.push('registered missing: percentage skipped')
  else if (e.attended > e.registered) warnings.push(`attended (${e.attended}) is above registered (${e.registered}): walk-ins? confirm`)
  if (!e.notes) warnings.push('notes missing')
  if (!e.feedback?.length) warnings.push('no feedback provided')
  if (!e.outcomes?.length) warnings.push('no outcomes provided')
  return { errors, warnings }
}

/** Step 4: numbers computed by code, never by the model. */
export function lockedFacts(e: EventRecord) {
  const lines = [`Event name: ${e.name}`, `Event date: ${e.date}${e.endDate ? ` to ${e.endDate}` : ''}`, `Attended: ${e.attended}`]
  let pct: string | undefined
  if (e.registered !== undefined) {
    lines.push(`Registered: ${e.registered}`)
    if (e.registered > 0 && e.attended <= e.registered) {
      pct = (e.attended / e.registered * 100).toFixed(1)
      lines.push(`Attendance rate: ${e.attended}/${e.registered} = ${pct}%`)
    }
  }
  return { pct, text: lines.join('\n') }
}

/** Step 5: contradictions the code can see. A human resolves them. */
export function conflicts(e: EventRecord): string[] {
  const out: string[] = [], text = [e.notes ?? '', ...(e.feedback ?? [])].join(' ')
  const last = e.endDate ?? e.date
  for (const d of new Set(datesIn(text))) if (d < e.date || d > last) out.push(`Date conflict: form says ${e.date}, notes say ${d}`)
  for (const m of text.matchAll(/(\d+)\s+(?:participants|people|attendees|students)\s+(?:signed in|attended|were present|came)/gi))
    if (+m[1] !== e.attended) out.push(`Headcount conflict: form says ${e.attended}, notes say ${m[1]}`)
  return out
}

/** Numbered source lines so every claim can cite [S#]. */
export function sourceText(e: EventRecord): string {
  const L: string[] = []
  const add = (label: string, v?: string | number) => v !== undefined && v !== '' && L.push(`[S${L.length + 1}] ${label}: ${v}`)
  add('Event', e.name); add('Type', e.type); add('Date', e.date + (e.endDate ? ` to ${e.endDate}` : ''))
  add('Location', e.location); add('Organiser', e.organiser); add('Registered', e.registered); add('Attended', e.attended)
  e.objectives.forEach(x => add('Objective', x)); e.activities.forEach(x => add('Activity', x))
  if (e.notes) add('Notes', e.notes)
  ;(e.feedback ?? []).forEach(x => add('Feedback', x)); (e.outcomes ?? []).forEach(x => add('Outcome', x))
  return L.join('\n')
}

export const reportPart = (t: string) => (t.includes('---REPORT---') ? t.split('---REPORT---')[1].split('---CHECKLIST---')[0] : t)
const strip = (s: string) => s.replace(/\[S[\d,\sS]+\]/g, ' ').replace(/^\s*\d+[.)]\s/gm, ' ')
const nums = (s: string) => new Set(strip(s).match(/\d+(?:\.\d+)?/g) ?? [])

/** Step 7: automatic fact check of a draft against source + locked facts. */
export function factCheck(e: EventRecord, raw: string) {
  const d = reportPart(raw), issues: string[] = [], { pct } = lockedFacts(e), c = conflicts(e)
  const ok = new Set([...nums(sourceText(e)), ...(pct ? [pct, String(Math.round(+pct))] : [])])
  const bad = [...nums(d)].filter(n => !ok.has(n))
  if (bad.length) issues.push(`Numbers not in source: ${bad.join(', ')}`)
  for (const s of ['objectives', 'activities', 'outcomes', 'recommendations'])
    if (!new RegExp(`^#+\\s*.*${s}`, 'im').test(d)) issues.push(`Missing section: ${s}`)
  if (pct && !d.includes(pct)) issues.push(`Attendance rate ${pct}% not stated`)
  if (!d.includes(e.date) && !datesIn(d).includes(e.date) && !new RegExp(`\\b${+e.date.slice(8)}(st|nd|rd|th)?\\s+${MON[+e.date.slice(5, 7) - 1]}`, 'i').test(d)) issues.push('Event date not stated exactly')
  if (c.length && !/conflict|discrepanc|inconsisten/i.test(d)) issues.push('Source conflict not flagged')
  if (!e.feedback?.length && !/not provided|no feedback/i.test(d)) issues.push('Missing feedback not flagged')
  if (!e.outcomes?.length && !/not provided/i.test(d)) issues.push('Missing outcomes not flagged')
  return { pass: issues.length === 0, issues, unsupportedNumbers: bad.length }
}
