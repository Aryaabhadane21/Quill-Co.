import React, { useState } from 'react'
import {
  Download,
  RefreshCw,
  Save,
  ShieldCheck,
  Edit3,
  Check,
  AlertTriangle,
  ArrowLeft,
} from 'lucide-react'
import { api, ReportDetail } from '../services/api'
import { StatusBadge } from '../components/StatusBadge'

interface ReportPreviewPageProps {
  report: ReportDetail
  onUpdate: (updated: ReportDetail) => void
  onBack: () => void
}

export const ReportPreviewPage: React.FC<ReportPreviewPageProps> = ({
  report,
  onUpdate,
  onBack,
}) => {
  const [sections, setSections] = useState<Record<string, string>>(report.sections_json || {})
  const [title, setTitle] = useState(report.report_title)
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [regeneratingKey, setRegeneratingKey] = useState<string | null>(null)
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    setFeedbackMsg(null)
    try {
      const updated = await api.updateReport(report.id, {
        report_title: title,
        sections_json: sections,
        status: 'reviewed',
      })
      onUpdate(updated)
      setEditingKey(null)
      setFeedbackMsg('Report saved and verification refreshed.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const handleVerify = async () => {
    setVerifying(true)
    setError(null)
    try {
      await api.runVerification(report.id)
      const refreshed = await api.getReport(report.id)
      onUpdate(refreshed)
      setFeedbackMsg('Verification completed against source event data.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed')
    } finally {
      setVerifying(false)
    }
  }

  const handleRegenerateSection = async (key: string) => {
    setRegeneratingKey(key)
    setError(null)
    try {
      const updated = await api.regenerateSection(report.id, key)
      setSections(updated.sections_json || {})
      onUpdate(updated)
      setFeedbackMsg(`Section "${key}" regenerated and re-verified.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Section regeneration failed')
    } finally {
      setRegeneratingKey(null)
    }
  }

  const sectionEntries = Object.entries(sections).filter(([k]) => k !== 'Report Title')

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#DED8CC]">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs text-[#77756D] hover:text-[#292D29] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to My Reports
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-editorial text-2xl md:text-3xl font-semibold text-[#292D29]">
              {title}
            </h1>
            <StatusBadge status={report.verification_status} />
            {report.generation_mode === 'demo' && (
              <span className="px-2 py-0.5 rounded text-xs bg-[#B49A68]/20 text-[#6B5427] border border-[#B49A68]/40">
                Demo Mode (No API Key)
              </span>
            )}
          </div>
          <p className="text-xs text-[#77756D]">
            Prompt: {report.selected_prompt_id.toUpperCase()} ({report.prompt_version}) &bull; Last updated{' '}
            {new Date(report.updated_at).toLocaleString()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={verifying}
            onClick={handleVerify}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-[#DED8CC] bg-[#FFFDF8] text-xs font-medium text-[#292D29] hover:bg-[#EFEAE0] cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#344A3D]" />
            {verifying ? 'Verifying...' : 'Run Verification'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-[#344A3D] text-xs font-medium text-[#344A3D] hover:bg-[#344A3D]/5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Report'}
          </button>
          <a
            href={api.getPdfUrl(report.id)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#344A3D] text-[#FFFDF8] text-xs font-medium hover:bg-[#293B30]"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF
          </a>
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-3 rounded bg-[#344A3D]/10 border border-[#344A3D]/25 text-xs text-[#344A3D]">
          {feedbackMsg}
        </div>
      )}
      {error && (
        <div className="p-3 rounded bg-[#8C3B32]/10 border border-[#8C3B32]/30 text-xs text-[#8C3B32]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Document-Style Preview */}
        <div className="lg:col-span-2 bg-[#FFFDF8] border border-[#DED8CC] rounded-md p-8 space-y-6 shadow-xs">
          <div className="pb-4 border-b border-[#DED8CC]">
            <label className="block text-[11px] uppercase tracking-wider text-[#B49A68] font-medium mb-1">
              Official Document Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full font-editorial text-2xl font-semibold text-[#292D29] bg-transparent border-b border-transparent focus:border-[#DED8CC] focus:outline-none"
            />
          </div>

          {sectionEntries.length === 0 ? (
            <pre className="whitespace-pre-wrap text-sm text-[#292D29] font-sans leading-relaxed">
              {report.generated_content}
            </pre>
          ) : (
            sectionEntries.map(([key, content]) => (
              <div key={key} className="group border-b border-[#EFEAE0] pb-5 last:border-b-0">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="font-editorial text-lg font-semibold text-[#344A3D]">
                    {key}
                  </h2>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingKey(editingKey === key ? null : key)}
                      className="inline-flex items-center gap-1 text-xs text-[#77756D] hover:text-[#292D29] cursor-pointer"
                    >
                      {editingKey === key ? <Check className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
                      {editingKey === key ? 'Done' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      disabled={regeneratingKey === key}
                      onClick={() => handleRegenerateSection(key)}
                      className="inline-flex items-center gap-1 text-xs text-[#344A3D] hover:underline disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${regeneratingKey === key ? 'animate-spin' : ''}`} />
                      {regeneratingKey === key ? 'Regenerating...' : 'Regenerate'}
                    </button>
                  </div>
                </div>

                {editingKey === key ? (
                  <textarea
                    rows={6}
                    value={content}
                    onChange={(e) => setSections({ ...sections, [key]: e.target.value })}
                    className="w-full p-3 rounded border border-[#DED8CC] bg-[#F7F5EF] text-sm leading-relaxed"
                  />
                ) : (
                  <div className="text-sm text-[#292D29] leading-relaxed whitespace-pre-wrap">
                    {content}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Right Rail: Verified Source Facts & Warnings */}
        <div className="space-y-5">
          {report.missing_warnings && report.missing_warnings.length > 0 && (
            <div className="bg-[#FFFDF8] border border-[#B49A68]/50 rounded-md p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#7A6234]">
                <AlertTriangle className="w-4 h-4" />
                Missing Information Warnings
              </div>
              <ul className="list-disc pl-4 text-xs text-[#6B5427] space-y-1">
                {report.missing_warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {report.event && (
            <div className="bg-[#EFEAE0]/70 border border-[#DED8CC] rounded-md p-5 space-y-3">
              <h3 className="font-editorial text-base font-semibold text-[#292D29]">
                Verified Source Facts
              </h3>
              <p className="text-[11px] text-[#77756D]">
                Deterministic source values stored separately from AI-drafted prose.
              </p>
              <dl className="text-xs space-y-1.5">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#77756D]">Event:</dt>
                  <dd className="font-medium text-right">{report.event.event_name}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#77756D]">Date:</dt>
                  <dd className="font-medium text-right">{report.event.event_date}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#77756D]">Registered:</dt>
                  <dd className="font-medium text-right">
                    {report.event.registered_participants ?? 'Not provided'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#77756D]">Attended:</dt>
                  <dd className="font-medium text-right">{report.event.actual_attendance}</dd>
                </div>
              </dl>
            </div>
          )}

          <div className="bg-[#FFFDF8] border border-[#DED8CC] rounded-md p-5 space-y-3">
            <h3 className="font-editorial text-base font-semibold text-[#292D29]">
              Verification Summary
            </h3>
            <div className="space-y-2">
              {report.verification_records.map((rec) => (
                <div key={rec.id} className="p-2.5 rounded border border-[#EFEAE0] bg-[#F7F5EF]/60 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#292D29]">{rec.check_type}</span>
                    <StatusBadge status={rec.result} />
                  </div>
                  <p className="text-[#77756D] leading-snug">{rec.explanation}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
