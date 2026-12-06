import React, { useEffect, useState } from 'react'
import { RefreshCw, ShieldCheck } from 'lucide-react'
import { api, ReportDetail, ReportSummary, VerificationRunResponse } from '../services/api'
import { StatusBadge } from '../components/StatusBadge'

export const VerificationPage: React.FC = () => {
  const [reports, setReports] = useState<ReportSummary[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [reportDetail, setReportDetail] = useState<ReportDetail | null>(null)
  const [verification, setVerification] = useState<VerificationRunResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.listReports()
      .then((list) => {
        setReports(list)
        if (list.length > 0) setSelectedId(list[0].id)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!selectedId) return
    Promise.all([api.getReport(selectedId), api.getVerification(selectedId)])
      .then(([rep, ver]) => {
        setReportDetail(rep)
        setVerification(ver)
      })
      .catch((err) => setError(err.message))
  }, [selectedId])

  const handleRerun = async () => {
    if (!selectedId) return
    setRunning(true)
    setError(null)
    try {
      const res = await api.runVerification(selectedId)
      setVerification(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed')
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-[#DED8CC]">
        <p className="text-xs uppercase tracking-widest text-[#B49A68] font-medium mb-1">
          Verification Centre
        </p>
        <h1 className="font-editorial text-3xl font-semibold text-[#292D29]">
          Accuracy, before publication.
        </h1>
        <p className="mt-1.5 text-sm text-[#77756D]">
          Deterministic comparison of generated report statements against original source records.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded bg-[#8C3B32]/10 border border-[#8C3B32]/30 text-xs text-[#8C3B32]">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[#77756D]">Loading reports...</p>
      ) : reports.length === 0 ? (
        <div className="bg-[#FFFDF8] border border-[#DED8CC] rounded-md p-10 text-center">
          <ShieldCheck className="w-8 h-8 text-[#A5AD98] mx-auto mb-2" />
          <p className="font-editorial text-lg text-[#292D29]">No reports to verify yet</p>
          <p className="text-sm text-[#77756D] mt-1">
            Generate a report in Create Report to inspect its factual verification checks here.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-[#FFFDF8] border border-[#DED8CC] rounded-md p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <label className="text-xs font-medium uppercase tracking-wider text-[#77756D]">
                Select Report:
              </label>
              <select
                value={selectedId ?? ''}
                onChange={(e) => setSelectedId(Number(e.target.value))}
                className="px-3 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-sm"
              >
                {reports.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.report_title} ({r.event_date})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              disabled={running}
              onClick={handleRerun}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#344A3D] text-[#FFFDF8] text-xs font-medium hover:bg-[#293B30] disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${running ? 'animate-spin' : ''}`} />
              {running ? 'Running Checks...' : 'Re-run Verification'}
            </button>
          </div>

          {verification && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-[#FFFDF8] border border-[#DED8CC] rounded-md p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#DED8CC]">
                  <div className="flex items-center gap-3">
                    <h2 className="font-editorial text-xl font-semibold text-[#292D29]">
                      Verification Checks
                    </h2>
                    <StatusBadge status={verification.overall_status} />
                  </div>
                  <span className="text-xs text-[#77756D]">
                    {verification.verified_count} Verified &bull; {verification.warning_count} Warning &bull;{' '}
                    {verification.needs_review_count} Needs Review
                  </span>
                </div>

                <div className="space-y-3">
                  {verification.records.map((rec) => (
                    <div
                      key={rec.id}
                      className="p-4 rounded border border-[#DED8CC] bg-[#F7F5EF]/50 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-[#292D29]">{rec.check_type}</span>
                        <StatusBadge status={rec.result} />
                      </div>
                      <p className="text-xs text-[#292D29]">{rec.explanation}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px] text-[#77756D]">
                        <div className="p-2 rounded bg-[#FFFDF8] border border-[#EFEAE0]">
                          <strong>Source:</strong> {rec.source_value || '—'}
                        </div>
                        <div className="p-2 rounded bg-[#FFFDF8] border border-[#EFEAE0]">
                          <strong>Report:</strong> {rec.generated_value || '—'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Original Source Data Panel */}
              {reportDetail?.event && (
                <div className="bg-[#EFEAE0]/70 border border-[#DED8CC] rounded-md p-6 space-y-3 h-fit">
                  <h3 className="font-editorial text-lg font-semibold text-[#292D29]">
                    Original Source Record
                  </h3>
                  <dl className="text-xs space-y-2">
                    <div>
                      <dt className="text-[#77756D]">Event Name</dt>
                      <dd className="font-medium text-[#292D29]">{reportDetail.event.event_name}</dd>
                    </div>
                    <div>
                      <dt className="text-[#77756D]">Event Date</dt>
                      <dd className="font-medium text-[#292D29]">
                        {reportDetail.event.event_date}
                        {reportDetail.event.end_date ? ` to ${reportDetail.event.end_date}` : ''}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#77756D]">Participants</dt>
                      <dd className="font-medium text-[#292D29]">
                        Registered: {reportDetail.event.registered_participants ?? 'Not provided'} | Attended:{' '}
                        {reportDetail.event.actual_attendance}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#77756D]">Supporting Notes</dt>
                      <dd className="text-[#292D29] whitespace-pre-wrap">
                        {reportDetail.event.supporting_notes || 'Not provided'}
                      </dd>
                    </div>
                  </dl>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
