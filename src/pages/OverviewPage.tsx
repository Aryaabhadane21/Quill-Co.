import React, { useEffect, useState } from 'react'
import { Plus, Eye, Download, FilePlus2, Sparkles, ShieldCheck, BookOpen, ArrowRight } from 'lucide-react'
import { api, DashboardStats } from '../services/api'
import { StatusBadge } from '../components/StatusBadge'
import { NavKey } from '../components/Layout'

interface OverviewPageProps {
  onNavigate: (nav: NavKey) => void
  onOpenReport: (reportId: number) => void
}

export const OverviewPage: React.FC<OverviewPageProps> = ({ onNavigate, onOpenReport }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    api.getStats()
      .then((data) => {
        if (active) setStats(data)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="space-y-8">
      {/* Editorial Hero */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#DED8CC]">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#B49A68] font-medium mb-2">
            Quill &amp; Co. Studio
          </p>
          <h1 className="font-editorial text-3xl md:text-4xl font-semibold text-[#292D29] tracking-tight">
            Good morning. Let&apos;s put your work into words.
          </h1>
          <p className="mt-2 text-[#77756D] text-base max-w-2xl">
            Your workspace for thoughtful, accurate and professional documentation.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('create')}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-[#344A3D] text-[#FFFDF8] text-sm font-medium hover:bg-[#293B30] transition-colors shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Create New Report
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-md bg-[#8C3B32]/10 border border-[#8C3B32]/30 text-sm text-[#8C3B32]">
          Unable to load workspace statistics: {error}
        </div>
      )}

      {/* Overview Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Reports Generated', value: stats?.total_reports ?? 0 },
          { label: 'Reports This Month', value: stats?.reports_this_month ?? 0 },
          { label: 'Pending Reviews', value: stats?.pending_reviews ?? 0 },
          { label: 'Verified Reports', value: stats?.verified_reports ?? 0 },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-[#FFFDF8] border border-[#DED8CC] rounded-md p-5"
          >
            <p className="text-xs uppercase tracking-wider text-[#77756D] font-medium">
              {item.label}
            </p>
            <p className="mt-2 font-editorial text-3xl font-semibold text-[#292D29]">
              {loading ? '—' : item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Main Grid: Recent Reports + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-[#FFFDF8] border border-[#DED8CC] rounded-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-editorial text-xl font-semibold text-[#292D29]">
              Recent Reports
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-medium text-[#344A3D] hover:underline cursor-pointer"
            >
              View all reports
            </button>
          </div>

          {loading ? (
            <p className="text-sm text-[#77756D] py-8 text-center">Loading reports...</p>
          ) : !stats || stats.recent_reports.length === 0 ? (
            <div className="py-10 px-4 text-center border border-dashed border-[#DED8CC] rounded-md bg-[#F7F5EF]">
              <p className="font-editorial text-lg text-[#292D29]">No reports generated yet</p>
              <p className="mt-1 text-sm text-[#77756D] max-w-md mx-auto">
                Begin by entering your event details or uploading supporting notes to generate your first verified report.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('create')}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#344A3D] text-[#FFFDF8] text-sm font-medium hover:bg-[#293B30] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Create Report
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#DED8CC] text-xs uppercase tracking-wider text-[#77756D]">
                    <th className="py-2.5 pr-4 font-medium">Report Title</th>
                    <th className="py-2.5 pr-4 font-medium">Event Date</th>
                    <th className="py-2.5 pr-4 font-medium">Generated</th>
                    <th className="py-2.5 pr-4 font-medium">Status</th>
                    <th className="py-2.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DED8CC]">
                  {stats.recent_reports.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F7F5EF]/60">
                      <td className="py-3 pr-4 font-medium text-[#292D29]">{r.report_title}</td>
                      <td className="py-3 pr-4 text-[#77756D] whitespace-nowrap">{r.event_date}</td>
                      <td className="py-3 pr-4 text-[#77756D] whitespace-nowrap">
                        {new Date(r.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <StatusBadge status={r.verification_status} />
                      </td>
                      <td className="py-3 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => onOpenReport(r.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#DED8CC] text-xs text-[#292D29] hover:bg-[#EFEAE0] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Preview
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
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="bg-[#FFFDF8] border border-[#DED8CC] rounded-md p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[#292D29] mb-4">
              Your Documentation Workspace
            </h2>
            <div className="space-y-3">
              {[
                {
                  title: 'Create a report',
                  desc: 'Structure event details, notes, and uploads into a polished document.',
                  icon: FilePlus2,
                  nav: 'create' as NavKey,
                },
                {
                  title: 'Compare prompts',
                  desc: 'Evaluate Essential, Editor, and Verified prompt outputs side by side.',
                  icon: Sparkles,
                  nav: 'prompts' as NavKey,
                },
                {
                  title: 'Review verification results',
                  desc: 'Inspect deterministic checks for dates, attendance, and claims.',
                  icon: ShieldCheck,
                  nav: 'verification' as NavKey,
                },
                {
                  title: 'Browse sample reports',
                  desc: 'Examine two complete demonstration records and reports.',
                  icon: BookOpen,
                  nav: 'samples' as NavKey,
                },
              ].map((action) => {
                const Icon = action.icon
                return (
                  <button
                    key={action.title}
                    type="button"
                    onClick={() => onNavigate(action.nav)}
                    className="w-full text-left p-3.5 rounded-md border border-[#DED8CC] bg-[#F7F5EF]/60 hover:bg-[#EFEAE0] transition-colors flex items-start gap-3 group cursor-pointer"
                  >
                    <Icon className="w-4 h-4 mt-0.5 text-[#344A3D] shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-[#292D29]">{action.title}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#77756D] group-hover:translate-x-0.5 transition-transform" />
                      </div>
                      <p className="text-xs text-[#77756D] mt-0.5 leading-relaxed">{action.desc}</p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
