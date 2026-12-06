import React, { useState } from 'react'
import { Plus, Trash2, Upload, AlertTriangle, FileCheck2, Sparkles, Save, RotateCcw } from 'lucide-react'
import { api, ActivityItem, EventPayload, ReportDetail, UploadedSourceMeta } from '../services/api'

interface CreateReportPageProps {
  onReportCreated: (report: ReportDetail) => void
}

const INITIAL_FORM = {
  event_name: '',
  event_type: 'workshop',
  event_date: '',
  end_date: '',
  event_location: '',
  organiser: '',
  registered_participants: '',
  actual_attendance: '',
  objectives: [''],
  activities: [{ name: '', description: '', duration: '', notes: '' }] as ActivityItem[],
  supporting_notes: '',
  observations: '',
  discussions: '',
  additional_details: '',
  feedbackText: '',
  outcomesText: '',
  prompt_id: 'p2',
}

const GENERATION_STAGES = [
  'Organising event information',
  'Processing source records',
  'Generating report sections',
  'Checking factual consistency',
  'Preparing the final report',
]

export const CreateReportPage: React.FC<CreateReportPageProps> = ({ onReportCreated }) => {
  const [form, setForm] = useState(INITIAL_FORM)
  const [uploadedSources, setUploadedSources] = useState<UploadedSourceMeta[]>([])
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [stageIndex, setStageIndex] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [showSummary, setShowSummary] = useState(false)

  const buildPayload = (): EventPayload => {
    const regNum = form.registered_participants.trim() === '' ? undefined : Number(form.registered_participants)
    const attNum = form.actual_attendance.trim() === '' ? 0 : Number(form.actual_attendance)
    return {
      event_name: form.event_name.trim(),
      event_type: form.event_type,
      event_date: form.event_date.trim(),
      end_date: form.end_date.trim() || undefined,
      event_location: form.event_location.trim() || undefined,
      organiser: form.organiser.trim() || undefined,
      registered_participants: Number.isFinite(regNum) ? regNum : undefined,
      actual_attendance: Number.isFinite(attNum) ? attNum : 0,
      objectives: form.objectives.map((o) => o.trim()).filter(Boolean),
      activities: form.activities.filter((a) => a.name.trim()),
      feedback: form.feedbackText.split('\n').map((s) => s.trim()).filter(Boolean),
      outcomes: form.outcomesText.split('\n').map((s) => s.trim()).filter(Boolean),
      supporting_notes: form.supporting_notes.trim() || undefined,
      observations: form.observations.trim() || undefined,
      discussions: form.discussions.trim() || undefined,
      additional_details: form.additional_details.trim() || undefined,
      uploaded_sources: uploadedSources,
    }
  }

  const missingWarnings = (() => {
    const w: string[] = []
    if (!form.event_location.trim()) w.push('Event location is not provided.')
    if (!form.organiser.trim()) w.push('Organising department or organisation is not provided.')
    if (!form.registered_participants.trim()) w.push('Registered participants not provided; attendance rate percentage will be omitted.')
    if (form.objectives.every((o) => !o.trim())) w.push('No event objectives entered.')
    if (form.activities.every((a) => !a.name.trim())) w.push('No activities conducted entered.')
    if (!form.feedbackText.trim()) w.push('Participant feedback is not provided (will be marked as Not provided).')
    if (!form.outcomesText.trim()) w.push('Observed outcomes are not provided (will not be fabricated).')
    return w
  })()

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadError(null)
    setUploading(true)
    try {
      const meta = await api.uploadSourceFile(file)
      setUploadedSources((prev) => [...prev, meta])
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'File upload failed')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleSubmit = async (saveAsDraft: boolean) => {
    setError(null)
    const payload = buildPayload()
    if (!payload.event_name || !payload.event_date) {
      setError('Please provide at least an Event Name and Event Date.')
      return
    }
    setSubmitting(true)
    setStageIndex(0)
    const timer = window.setInterval(() => {
      setStageIndex((prev) => (prev < GENERATION_STAGES.length - 1 ? prev + 1 : prev))
    }, 1200)
    try {
      const report = await api.generateReport(payload, form.prompt_id, saveAsDraft)
      onReportCreated(report)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate report')
    } finally {
      window.clearInterval(timer)
      setSubmitting(false)
    }
  }

  const handleClear = () => {
    setForm(INITIAL_FORM)
    setUploadedSources([])
    setError(null)
    setUploadError(null)
    setShowSummary(false)
  }

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-[#DED8CC]">
        <p className="text-xs uppercase tracking-widest text-[#B49A68] font-medium mb-1">
          Structured Intake
        </p>
        <h1 className="font-editorial text-3xl font-semibold text-[#292D29]">
          Create Professional Report
        </h1>
        <p className="mt-1.5 text-sm text-[#77756D]">
          Supply verified event details and supporting records. Optional fields left blank will be flagged honestly rather than invented.
        </p>
      </div>

      {submitting && (
        <div className="bg-[#FFFDF8] border border-[#344A3D]/40 rounded-md p-6 space-y-4">
          <div className="flex items-center gap-2.5 text-[#344A3D] font-medium text-sm">
            <Sparkles className="w-4 h-4 animate-pulse" />
            <span>Processing Report Generation...</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            {GENERATION_STAGES.map((stage, idx) => (
              <div
                key={stage}
                className={`p-3 rounded border text-xs transition-colors ${
                  idx <= stageIndex
                    ? 'bg-[#344A3D] text-[#FFFDF8] border-[#344A3D]'
                    : 'bg-[#F7F5EF] text-[#77756D] border-[#DED8CC]'
                }`}
              >
                <span className="font-medium block mb-0.5">Step {idx + 1}</span>
                {stage}
              </div>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-md bg-[#8C3B32]/10 border border-[#8C3B32]/30 text-sm text-[#8C3B32]">
          {error}
        </div>
      )}

      <div className="space-y-6">
        {/* Section A — Event Information */}
        <section className="bg-[#FFFDF8] border border-[#DED8CC] rounded-md p-6 space-y-4">
          <h2 className="font-editorial text-lg font-semibold text-[#292D29]">
            Section A — Event Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#77756D] uppercase tracking-wider mb-1">
                Event Name *
              </label>
              <input
                type="text"
                value={form.event_name}
                onChange={(e) => setForm({ ...form, event_name: e.target.value })}
                placeholder="e.g., Web Development Training Workshop"
                className="w-full px-3 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-sm focus:outline-none focus:border-[#344A3D]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#77756D] uppercase tracking-wider mb-1">
                Event Type
              </label>
              <select
                value={form.event_type}
                onChange={(e) => setForm({ ...form, event_type: e.target.value })}
                className="w-full px-3 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-sm focus:outline-none focus:border-[#344A3D]"
              >
                <option value="workshop">Workshop</option>
                <option value="seminar">Seminar</option>
                <option value="training">Training</option>
                <option value="conference">Conference</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#77756D] uppercase tracking-wider mb-1">
                Event Date *
              </label>
              <input
                type="date"
                value={form.event_date}
                onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                className="w-full px-3 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-sm focus:outline-none focus:border-[#344A3D]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#77756D] uppercase tracking-wider mb-1">
                End Date (if multi-day)
              </label>
              <input
                type="date"
                value={form.end_date}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                className="w-full px-3 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-sm focus:outline-none focus:border-[#344A3D]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#77756D] uppercase tracking-wider mb-1">
                Event Location
              </label>
              <input
                type="text"
                value={form.event_location}
                onChange={(e) => setForm({ ...form, event_location: e.target.value })}
                placeholder="e.g., Hall B"
                className="w-full px-3 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-sm focus:outline-none focus:border-[#344A3D]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#77756D] uppercase tracking-wider mb-1">
                Organising Department or Organisation
              </label>
              <input
                type="text"
                value={form.organiser}
                onChange={(e) => setForm({ ...form, organiser: e.target.value })}
                placeholder="e.g., Department of Computer Science"
                className="w-full px-3 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-sm focus:outline-none focus:border-[#344A3D]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#77756D] uppercase tracking-wider mb-1">
                Registered Participants
              </label>
              <input
                type="number"
                min={0}
                value={form.registered_participants}
                onChange={(e) => setForm({ ...form, registered_participants: e.target.value })}
                placeholder="e.g., 40"
                className="w-full px-3 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-sm focus:outline-none focus:border-[#344A3D]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#77756D] uppercase tracking-wider mb-1">
                Number of Attendees
              </label>
              <input
                type="number"
                min={0}
                value={form.actual_attendance}
                onChange={(e) => setForm({ ...form, actual_attendance: e.target.value })}
                placeholder="e.g., 35"
                className="w-full px-3 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-sm focus:outline-none focus:border-[#344A3D]"
              />
            </div>
          </div>
        </section>

        {/* Section B — Event Objectives */}
        <section className="bg-[#FFFDF8] border border-[#DED8CC] rounded-md p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-lg font-semibold text-[#292D29]">
              Section B — Event Objectives
            </h2>
            <button
              type="button"
              onClick={() => setForm({ ...form, objectives: [...form.objectives, ''] })}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#344A3D] hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Objective
            </button>
          </div>
          {form.objectives.map((obj, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                value={obj}
                onChange={(e) => {
                  const next = [...form.objectives]
                  next[idx] = e.target.value
                  setForm({ ...form, objectives: next })
                }}
                placeholder={`Objective ${idx + 1}`}
                className="flex-1 px-3 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-sm focus:outline-none focus:border-[#344A3D]"
              />
              {form.objectives.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setForm({ ...form, objectives: form.objectives.filter((_, i) => i !== idx) })
                  }
                  className="p-2 text-[#77756D] hover:text-[#8C3B32] cursor-pointer"
                  aria-label="Remove objective"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </section>

        {/* Section C — Activities Conducted */}
        <section className="bg-[#FFFDF8] border border-[#DED8CC] rounded-md p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-lg font-semibold text-[#292D29]">
              Section C — Activities Conducted
            </h2>
            <button
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  activities: [...form.activities, { name: '', description: '', duration: '', notes: '' }],
                })
              }
              className="inline-flex items-center gap-1 text-xs font-medium text-[#344A3D] hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Activity
            </button>
          </div>
          {form.activities.map((act, idx) => (
            <div key={idx} className="p-4 rounded border border-[#DED8CC] bg-[#F7F5EF]/50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-[#77756D]">
                  Activity {idx + 1}
                </span>
                {form.activities.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, activities: form.activities.filter((_, i) => i !== idx) })
                    }
                    className="text-xs text-[#8C3B32] hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={act.name}
                  onChange={(e) => {
                    const next = [...form.activities]
                    next[idx] = { ...next[idx], name: e.target.value }
                    setForm({ ...form, activities: next })
                  }}
                  placeholder="Activity Name"
                  className="px-3 py-2 rounded border border-[#DED8CC] bg-[#FFFDF8] text-sm"
                />
                <input
                  type="text"
                  value={act.duration || ''}
                  onChange={(e) => {
                    const next = [...form.activities]
                    next[idx] = { ...next[idx], duration: e.target.value }
                    setForm({ ...form, activities: next })
                  }}
                  placeholder="Duration (if available, e.g., 45 minutes)"
                  className="px-3 py-2 rounded border border-[#DED8CC] bg-[#FFFDF8] text-sm"
                />
                <input
                  type="text"
                  value={act.description}
                  onChange={(e) => {
                    const next = [...form.activities]
                    next[idx] = { ...next[idx], description: e.target.value }
                    setForm({ ...form, activities: next })
                  }}
                  placeholder="Description"
                  className="px-3 py-2 rounded border border-[#DED8CC] bg-[#FFFDF8] text-sm"
                />
                <input
                  type="text"
                  value={act.notes || ''}
                  onChange={(e) => {
                    const next = [...form.activities]
                    next[idx] = { ...next[idx], notes: e.target.value }
                    setForm({ ...form, activities: next })
                  }}
                  placeholder="Additional Notes"
                  className="px-3 py-2 rounded border border-[#DED8CC] bg-[#FFFDF8] text-sm"
                />
              </div>
            </div>
          ))}
        </section>

        {/* Section D — Supporting Information */}
        <section className="bg-[#FFFDF8] border border-[#DED8CC] rounded-md p-6 space-y-4">
          <h2 className="font-editorial text-lg font-semibold text-[#292D29]">
            Section D — Supporting Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#77756D] uppercase tracking-wider mb-1">
                Event Notes
              </label>
              <textarea
                rows={3}
                value={form.supporting_notes}
                onChange={(e) => setForm({ ...form, supporting_notes: e.target.value })}
                placeholder="Chronological notes, schedule changes, incidents..."
                className="w-full px-3 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#77756D] uppercase tracking-wider mb-1">
                Observations
              </label>
              <textarea
                rows={3}
                value={form.observations}
                onChange={(e) => setForm({ ...form, observations: e.target.value })}
                placeholder="Engagement levels, logistical observations..."
                className="w-full px-3 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#77756D] uppercase tracking-wider mb-1">
                Important Discussions
              </label>
              <textarea
                rows={2}
                value={form.discussions}
                onChange={(e) => setForm({ ...form, discussions: e.target.value })}
                placeholder="Key questions raised or decisions deferred..."
                className="w-full px-3 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#77756D] uppercase tracking-wider mb-1">
                Additional Event Details
              </label>
              <textarea
                rows={2}
                value={form.additional_details}
                onChange={(e) => setForm({ ...form, additional_details: e.target.value })}
                placeholder="Any other verified context..."
                className="w-full px-3 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-sm"
              />
            </div>
          </div>
        </section>

        {/* Section E & F — Feedback and Outcomes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="bg-[#FFFDF8] border border-[#DED8CC] rounded-md p-6 space-y-2">
            <h2 className="font-editorial text-lg font-semibold text-[#292D29]">
              Section E — Feedback
            </h2>
            <p className="text-xs text-[#77756D]">Enter one feedback item per line (optional).</p>
            <textarea
              rows={4}
              value={form.feedbackText}
              onChange={(e) => setForm({ ...form, feedbackText: e.target.value })}
              placeholder="Loved the live demo&#10;Wanted more practice time"
              className="w-full px-3 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-sm"
            />
          </section>

          <section className="bg-[#FFFDF8] border border-[#DED8CC] rounded-md p-6 space-y-2">
            <h2 className="font-editorial text-lg font-semibold text-[#292D29]">
              Section F — Event Outcomes
            </h2>
            <p className="text-xs text-[#77756D]">
              Enter observed outcomes only (one per line). Leave blank if not yet established.
            </p>
            <textarea
              rows={4}
              value={form.outcomesText}
              onChange={(e) => setForm({ ...form, outcomesText: e.target.value })}
              placeholder="32 students completed the practice page"
              className="w-full px-3 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-sm"
            />
          </section>
        </div>

        {/* Section G — Source File Upload */}
        <section className="bg-[#FFFDF8] border border-[#DED8CC] rounded-md p-6 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-lg font-semibold text-[#292D29]">
                Section G — Source File Upload
              </h2>
              <p className="text-xs text-[#77756D]">
                Accepted formats: <strong>.txt</strong>, <strong>.csv</strong>, <strong>.xlsx</strong> (max 5 MB). Extracted content is preserved for verification.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded border border-[#344A3D] text-[#344A3D] text-xs font-medium hover:bg-[#344A3D]/5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {uploading ? 'Processing file...' : 'Upload Source File'}
              <input
                type="file"
                accept=".txt,.csv,.xlsx"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
          {uploadError && (
            <p className="text-xs text-[#8C3B32]">{uploadError}</p>
          )}
          {uploadedSources.length > 0 && (
            <div className="space-y-2 pt-2">
              {uploadedSources.map((src, i) => (
                <div key={i} className="p-3 rounded border border-[#DED8CC] bg-[#F7F5EF] text-xs space-y-1">
                  <div className="flex items-center justify-between font-medium text-[#292D29]">
                    <span className="inline-flex items-center gap-1.5">
                      <FileCheck2 className="w-3.5 h-3.5 text-[#344A3D]" />
                      {src.filename} ({src.file_type}, {src.size_bytes} bytes)
                    </span>
                    <button
                      type="button"
                      onClick={() => setUploadedSources((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-[#8C3B32] hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap text-[#77756D] font-sans text-[11px] max-h-24 overflow-y-auto">
                    {src.raw_preview || src.extracted_summary}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Prompt Strategy + Pre-Generation Summary */}
        <section className="bg-[#FFFDF8] border border-[#DED8CC] rounded-md p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-editorial text-lg font-semibold text-[#292D29]">
                Prompt Strategy &amp; Pre-Generation Review
              </h2>
              <p className="text-xs text-[#77756D]">
                Choose which prompt template shapes the report, and review missing-field warnings.
              </p>
            </div>
            <select
              value={form.prompt_id}
              onChange={(e) => setForm({ ...form, prompt_id: e.target.value })}
              className="px-3 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-sm font-medium"
            >
              <option value="p1">Prompt 01 — The Essential</option>
              <option value="p2">Prompt 02 — The Editor (Recommended)</option>
              <option value="p3">Prompt 03 — The Verified</option>
            </select>
          </div>

          {missingWarnings.length > 0 && (
            <div className="p-3.5 rounded border border-[#B49A68]/50 bg-[#B49A68]/10 text-xs text-[#6B5427] space-y-1">
              <div className="flex items-center gap-1.5 font-medium">
                <AlertTriangle className="w-3.5 h-3.5" />
                Missing-Field Warnings (generation is not blocked):
              </div>
              <ul className="list-disc pl-5 space-y-0.5">
                {missingWarnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {showSummary && (
            <div className="p-4 rounded border border-[#DED8CC] bg-[#F7F5EF] text-xs space-y-1 text-[#292D29]">
              <p><strong>Event:</strong> {form.event_name || 'Not set'} ({form.event_type})</p>
              <p><strong>Date:</strong> {form.event_date || 'Not set'} {form.end_date ? `to ${form.end_date}` : ''}</p>
              <p><strong>Attendance:</strong> {form.actual_attendance || 0} attended / {form.registered_participants || 'N/A'} registered</p>
              <p><strong>Objectives:</strong> {form.objectives.filter(Boolean).length} | <strong>Activities:</strong> {form.activities.filter((a) => a.name.trim()).length} | <strong>Uploaded Files:</strong> {uploadedSources.length}</p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSummary(!showSummary)}
                className="px-3.5 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-xs font-medium text-[#292D29] hover:bg-[#EFEAE0] cursor-pointer"
              >
                {showSummary ? 'Hide Summary' : 'Review Supplied Summary'}
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-[#DED8CC] text-xs font-medium text-[#77756D] hover:bg-[#EFEAE0] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear Form
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSubmit(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded border border-[#344A3D] text-[#344A3D] text-sm font-medium hover:bg-[#344A3D]/5 disabled:opacity-50 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Save Draft
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSubmit(false)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-[#344A3D] text-[#FFFDF8] text-sm font-medium hover:bg-[#293B30] disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                {submitting ? 'Generating...' : 'Generate Report'}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
