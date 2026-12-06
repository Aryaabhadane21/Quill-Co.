import React, { useEffect, useState } from 'react'
import { Search, Eye, Download, Trash2, FolderOpen } from 'lucide-react'
import { api, ReportSummary } from '../services/api'
import { StatusBadge } from '../components/StatusBadge'

interface MyReportsPageProps {
  onOpenReport: (reportId: number) => void
}

export const MyReportsPage: React.FC<MyReportsPageProps> = ({ onOpenReport }) => {
  const [reports, setReports] = useState<ReportSummary[]>([])
  const [search, setSearch] = useState('')
  const [verificationFilter, setVerificationFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await api.listReports({
        search: search.trim() || undefined,
        verification_status: verificationFilter || undefined,
      })
      setReports(list)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reports')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verificationFilter])

  const handleDelete = async (id: number, title: string) => {
    if (!window.confirm(`Delete "${title}"? This action cannot be undone.`)) return
    try {
      await api.deleteReport(id)
      setReports((prev) => prev.filter((r) => r.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#DED8CC]">
        <p className="text-xs uppercase tracking-widest text-[#B49A68] font-medium mb-1">
          Archive
        </p>
        <h1 className="font-editorial text-3xl font-semibold text-[#292D29]">
          My Reports
        </h1>
        <p className="mt-1.5 text-sm text-[#77756D]">
          Search, review, edit, and export reports persisted in your Quill &amp; Co. database.
        </p>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#77756D] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load()}
            placeholder="Search by report title, event name, or type..."
            className="w-full pl-9 pr-3 py-2 rounded border border-[#DED8CC] bg-[#FFFDF8] text-sm focus:outline-none focus:border-[#344A3D]"
          />
        </div>
        <select
          value={verificationFilter}
          onChange={(e) => setVerificationFilter(e.target.value)}
          className="px-3 py-2 rounded border border-[#DED8CC] bg-[#FFFDF8] text-sm"
        >
          <option value="">All Verification Statuses</option>
          <option value="Verified">Verified</option>
          <option value="Warning">Warning</option>
          <option value="Needs Review">Needs Review</option>
        </select>
        <button
          type="button"
          onClick={load}
          className="px-4 py-2 rounded bg-[#344A3D] text-[#FFFDF8] text-sm font-medium hover:bg-[#293B30] cursor-pointer"
        >
          Search
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded bg-[#8C3B32]/10 border border-[#8C3B32]/30 text-xs text-[#8C3B32]">
          {error}
        </div>
      )}

      <div className="bg-[#FFFDF8] border border-[#DED8CC] rounded-md overflow-hidden">
        {loading ? (
          <p className="p-8 text-center text-sm text-[#77756D]">Loading report library...</p>
        ) : reports.length === 0 ? (
          <div className="p-12 text-center">
            <FolderOpen className="w-8 h-8 text-[#A5AD98] mx-auto mb-2" />
            <p className="font-editorial text-lg text-[#292D29]">No matching reports found</p>
            <p className="text-xs text-[#77756D] mt-1">
              Try clearing your filters or create a new report from the Create Report page.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DED8CC] bg-[#EFEAE0]/50 text-xs uppercase tracking-wider text-[#77756D]">
                  <th className="py-3 px-4 font-medium">Report Title</th>
                  <th className="py-3 px-4 font-medium">Type</th>
                  <th className="py-3 px-4 font-medium">Event Date</th>
                  <th className="py-3 px-4 font-medium">Generated</th>
                  <th className="py-3 px-4 font-medium">Verification</th>
                  <th className="py-3 px-4 font-medium">Modified</th>
                  <th className="py-3 px-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE0]">
                {reports.map((r) => (
                  <tr key={r.id} className="hover:bg-[#F7F5EF]/60">
                    <td className="py-3 px-4 font-medium text-[#292D29]">{r.report_title}</td>
                    <td className="py-3 px-4 text-[#77756D] capitalize">{r.event_type}</td>
                    <td className="py-3 px-4 text-[#77756D] whitespace-nowrap">{r.event_date}</td>
                    <td className="py-3 px-4 text-[#77756D] whitespace-nowrap">
                      {new Date(r.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusBadge status={r.verification_status} />
                    </td>
                    <td className="py-3 px-4 text-[#77756D] whitespace-nowrap">
                      {new Date(r.updated_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => onOpenReport(r.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#DED8CC] text-xs text-[#292D29] hover:bg-[#EFEAE0] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Open / Edit
                      </button>
                      <a
                        href={api.getPdfUrl(r.id)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#DED8CC] text-xs text-[#344A3D] hover:bg-[#EFEAE0]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        PDF
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDelete(r.id, r.report_title)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#DED8CC] text-xs text-[#8C3B32] hover:bg-[#8C3B32]/10 cursor-pointer"
                        aria-label={`Delete ${r.report_title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
