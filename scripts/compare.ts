import { mkdirSync, writeFileSync } from 'node:fs'
import { SCENARIOS } from '../src/data/scenarios'
import { PROMPTS, PROMPT_VERSION, PromptId } from '../src/prompts'
import { factCheck, validate } from '../src/core/pipeline'
import { gemini } from '../src/core/gemini'

const key = process.env.GEMINI_API_KEY, model = process.env.GEMINI_MODEL
if (!key || !model) throw new Error('Set GEMINI_API_KEY and GEMINI_MODEL in .env (see .env.example)')
mkdirSync('comparison', { recursive: true })
const rows: string[] = ['| Scenario | Prompt | Seconds | Auto checks | Unsupported numbers | Issues |', '|---|---|---|---|---|---|']
for (const e of SCENARIOS) {
  const v = validate(e)
  if (v.errors.length) { rows.push(`| ${e.id} | all | - | BLOCKED | - | ${v.errors.join('; ')} |`); continue }
  for (const id of ['p1', 'p2', 'p3'] as PromptId[]) {
    const t0 = Date.now()
    try {
      const out = await gemini(PROMPTS[id](e), key, model)
      const s = ((Date.now() - t0) / 1000).toFixed(1), r = factCheck(e, out)
      writeFileSync(`comparison/${e.id}_${id}.md`, out)
      rows.push(`| ${e.id} | ${id} | ${s} | ${r.pass ? 'PASS' : 'FAIL'} | ${r.unsupportedNumbers} | ${r.issues.join('; ') || '-'} |`)
    } catch (err) { rows.push(`| ${e.id} | ${id} | - | ERROR | - | ${String(err).slice(0, 80)} |`) }
  }
}
writeFileSync('comparison/results.md', `# Automatic results (prompts ${PROMPT_VERSION}, model ${model})\nCode checks only. Human rubric scores (0 to 5) are added separately.\n\n${rows.join('\n')}\n`)
console.log(rows.join('\n'))
