import React, { useEffect, useState } from 'react'
import { Play, Save, Award, AlertCircle } from 'lucide-react'
import { api, EventPayload, PromptCompareResponse, PromptTemplate } from '../services/api'
import { StatusBadge } from '../components/StatusBadge'

const PRESET_EVENTS: Array<{ label: string; payload: EventPayload }> = [
  {
    label: 'Test 1 — Complete Event (Web Dev Workshop)',
    payload: {
      event_name: 'Web Development Training Workshop',
      event_type: 'workshop',
      event_date: '2026-11-15',
      event_location: 'Hall B',
      organiser: 'Department of Computer Science',
      registered_participants: 40,
      actual_attendance: 35,
      objectives: ['Introduce HTML, CSS and JavaScript basics', 'Let students build a simple web page'],
      activities: [
        { name: 'Introduction', description: 'Overview', duration: '30 minutes' },
        { name: 'HTML and CSS session by Rahul Mehta', description: 'Core markup and styling', duration: '60 minutes' },
        { name: 'Live build demonstration', description: 'Guided build', duration: '45 minutes' },
      ],
      supporting_notes: 'Rahul started 15 minutes late. The projector failed for 10 minutes during the CSS part.',
      feedback: ['Loved the live demo', 'Too fast in the CSS part', 'Handouts would help'],
      outcomes: ['32 students completed the practice page'],
      uploaded_sources: [],
    },
  },
  {
    label: 'Test 2 — Missing Information (Faculty Seminar)',
    payload: {
      event_name: 'Faculty Development Seminar on Outcome-Based Education',
      event_type: 'seminar',
      event_date: '2026-10-08',
      event_location: 'Seminar Room 2',
      registered_participants: 25,
      actual_attendance: 21,
      objectives: ['Explain outcome-based assessment', 'Discuss a common rubric'],
      activities: [
        { name: 'Keynote by Dr Iyer', description: 'Assessment overview', duration: '45 minutes' },
        { name: 'Open discussion on rubrics', description: 'Faculty discussion', duration: '55 minutes' },
      ],
      supporting_notes: 'Discussion ran over by 40 minutes. Nothing formally approved yet.',
      feedback: [],
      outcomes: [],
      uploaded_sources: [],
    },
  },
  {
    label: 'Test 4 — Contradictory Records (Cyber Safety)',
    payload: {
      event_name: 'Cyber Safety Awareness Session',
      event_type: 'workshop',
      event_date: '2026-11-20',
      event_location: 'Auditorium',
      registered_participants: 50,
      actual_attendance: 42,
      objectives: ['Raise awareness of phishing', 'Explain safe password habits'],
      activities: [
        { name: 'Talk on phishing', description: 'Threat examples', duration: '40 minutes' },
        { name: 'Password demonstration', description: 'Best practices', duration: '30 minutes' },
      ],
      supporting_notes: 'The session was held on 21 November 2026 after a room change. 45 participants signed in at the desk.',
      feedback: ['Very practical', 'Needed more examples'],
      outcomes: ['Participants completed the quiz'],
      uploaded_sources: [],
    },
  },
]

export const PromptStudioPage: React.FC = () => {
  const [prompts, setPrompts] = useState<PromptTemplate[]>([])
  const [activePromptId, setActivePromptId] = useState('p1')
  const [editContent, setEditContent] = useState('')
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0)
  const [comparing, setComparing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [comparison, setComparison] = useState<PromptCompareResponse | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.listPrompts()
      .then((list) => {
        setPrompts(list)
        if (list.length > 0) {
          setActivePromptId(list[0].id)
          setEditContent(list[0].content)
        }
      })
      .catch((err) => setError(err.message))
  }, [])

  const activePrompt = prompts.find((p) => p.id === activePromptId)

  const handleSelectPrompt = (id: string) => {
    setActivePromptId(id)
    const found = prompts.find((p) => p.id === id)
    if (found) setEditContent(found.content)
    setMsg(null)
  }

  const handleSavePrompt = async () => {
    if (!activePrompt) return
    setSaving(true)
    setError(null)
    setMsg(null)
    try {
      const updated = await api.updatePrompt(activePrompt.id, { content: editContent })
      setPrompts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
      setMsg(`Saved ${updated.name}.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save prompt')
    } finally {
      setSaving(false)
    }
  }

  const handleCompareAll = async () => {
    setComparing(true)
    setError(null)
    setMsg(null)
    try {
      const res = await api.comparePrompts(PRESET_EVENTS[selectedPresetIdx].payload, ['p1', 'p2', 'p3'])
      setComparison(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Comparison failed')
    } finally {
      setComparing(false)
    }
  }

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-[#DED8CC]">
        <p className="text-xs uppercase tracking-widest text-[#B49A68] font-medium mb-1">
          Prompt Engineering
        </p>
        <h1 className="font-editorial text-3xl font-semibold text-[#292D29]">
          Prompt Studio
        </h1>
        <p className="mt-1.5 text-sm text-[#77756D]">
          Explore how different instructions shape the quality, factual grounding, and structure of a professional report.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded bg-[#8C3B32]/10 border border-[#8C3B32]/30 text-xs text-[#8C3B32] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}
      {msg && (
        <div className="p-3.5 rounded bg-[#344A3D]/10 border border-[#344A3D]/25 text-xs text-[#344A3D]">
          {msg}
        </div>
      )}

      {/* Three Prompt Templates Editor */}
      <div className="bg-[#FFFDF8] border border-[#DED8CC] rounded-md p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {prompts.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelectPrompt(p.id)}
              className={`text-left p-4 rounded-md border transition-colors cursor-pointer ${
                p.id === activePromptId
                  ? 'border-[#344A3D] bg-[#344A3D]/5'
                  : 'border-[#DED8CC] bg-[#F7F5EF]/50 hover:bg-[#EFEAE0]'
              }`}
            >
              <p className="font-editorial text-base font-semibold text-[#292D29]">{p.name}</p>
              <p className="text-xs text-[#B49A68] font-medium mt-0.5">{p.subtitle}</p>
              <p className="text-xs text-[#77756D] mt-1.5 leading-relaxed">{p.description}</p>
            </button>
          ))}
        </div>

        {activePrompt && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium uppercase tracking-wider text-[#77756D]">
                Prompt Template Content ({activePrompt.id.toUpperCase()} &bull; {activePrompt.version})
              </label>
              <button
                type="button"
                disabled={saving}
                onClick={handleSavePrompt}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded border border-[#344A3D] text-xs font-medium text-[#344A3D] hover:bg-[#344A3D]/5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Saving...' : 'Save Revision'}
              </button>
            </div>
            <textarea
              rows={9}
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full p-3.5 rounded border border-[#DED8CC] bg-[#F7F5EF] text-xs font-mono leading-relaxed text-[#292D29]"
            />
          </div>
        )}
      </div>

      {/* Execute & Compare All Three Prompts */}
      <div className="bg-[#FFFDF8] border border-[#DED8CC] rounded-md p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[#292D29]">
              Side-by-Side Prompt Comparison
            </h2>
            <p className="text-xs text-[#77756D] mt-0.5">
              Run all three prompts against identical event data and evaluate them with the 10-criteria factual rubric.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedPresetIdx}
              onChange={(e) => setSelectedPresetIdx(Number(e.target.value))}
              className="px-3 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-xs font-medium"
            >
              {PRESET_EVENTS.map((item, idx) => (
                <option key={item.label} value={idx}>
                  {item.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={comparing}
              onClick={handleCompareAll}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#344A3D] text-[#FFFDF8] text-xs font-medium hover:bg-[#293B30] disabled:opacity-50 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {comparing ? 'Running 3 Prompts...' : 'Run & Compare All 3 Prompts'}
            </button>
          </div>
        </div>

        {comparison && (
          <div className="space-y-6 pt-2">
            {/* Recommendation Banner */}
            <div className="p-4 rounded border border-[#344A3D]/30 bg-[#344A3D]/5 flex items-start gap-3">
              <Award className="w-5 h-5 text-[#B49A68] shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-semibold text-[#292D29]">
                  Recommended Strategy: {comparison.results.find((r) => r.prompt_id === comparison.recommended_prompt_id)?.prompt_name}
                </p>
                <p className="text-[#77756D]">{comparison.recommendation_reason}</p>
              </div>
            </div>

            {/* Rubric Comparison Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#DED8CC] text-[#77756D] uppercase tracking-wider">
                    <th className="py-2 pr-4">Rubric Criterion (0–5)</th>
                    {comparison.results.map((r) => (
                      <th key={r.prompt_id} className="py-2 px-3 font-medium">
                        {r.prompt_name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE0]">
                  {[
                    ['Completeness', 'completeness'],
                    ['Factual Accuracy', 'factual_accuracy'],
                    ['Date Accuracy', 'date_accuracy'],
                    ['Numerical Accuracy', 'numerical_accuracy'],
                    ['Clarity', 'clarity'],
                    ['Professional Tone', 'professional_tone'],
                    ['Structure', 'structure'],
                    ['Summary Quality', 'summary_quality'],
                    ['Recommendation Relevance', 'recommendation_relevance'],
                    ['Unsupported Claims (5 = none)', 'unsupported_claims'],
                  ].map(([label, key]) => (
                    <tr key={key}>
                      <td className="py-2 pr-4 font-medium text-[#292D29]">{label}</td>
                      {comparison.results.map((r) => (
                        <td key={r.prompt_id} className="py-2 px-3 text-[#292D29]">
                          {r.rubric[key as keyof typeof r.rubric]} / 5
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr className="bg-[#EFEAE0]/60 font-semibold">
                    <td className="py-2.5 pr-4 text-[#292D29]">Total Score</td>
                    {comparison.results.map((r) => (
                      <td key={r.prompt_id} className="py-2.5 px-3 text-[#344A3D]">
                        {r.rubric.total_score} / {r.rubric.max_score} ({r.elapsed_seconds}s)
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Side-by-side Generated Outputs */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {comparison.results.map((item) => (
                <div
                  key={item.prompt_id}
                  className="border border-[#DED8CC] rounded-md bg-[#F7F5EF]/60 p-4 flex flex-col space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#DED8CC]">
                    <span className="font-editorial text-sm font-semibold text-[#292D29]">
                      {item.prompt_name}
                    </span>
                    <StatusBadge status={item.verification_status} />
                  </div>
                  {item.issues.length > 0 && (
                    <div className="text-[11px] text-[#8C3B32] bg-[#8C3B32]/10 p-2 rounded">
                      {item.issues.join(' • ')}
                    </div>
                  )}
                  <pre className="whitespace-pre-wrap text-[11px] leading-relaxed text-[#292D29] font-sans max-h-96 overflow-y-auto">
                    {item.generated_content}
                  </pre>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
