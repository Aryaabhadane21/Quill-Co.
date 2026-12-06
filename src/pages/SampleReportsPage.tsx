import React, { useEffect, useState } from 'react'
import { BookOpen } from 'lucide-react'
import { api, SampleReport } from '../services/api'
import { StatusBadge } from '../components/StatusBadge'

type SampleTab = 'original' | 'structured' | 'prompt' | 'generated' | 'verification' | 'final'

export const SampleReportsPage: React.FC = () => {
  const [samples, setSamples] = useState<SampleReport[]>([])
  const [selectedId, setSelectedId] = useState<string>('sample-1')
  const [activeTab, setActiveTab] = useState<SampleTab>('final')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.listSamples()
      .then((list) => {
        setSamples(list)
        if (list.length > 0) setSelectedId(list[0].id)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const current = samples.find((s) => s.id === selectedId)

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#DED8CC]">
        <p className="text-xs uppercase tracking-widest text-[#B49A68] font-medium mb-1">
          Demonstration Data
        </p>
        <h1 className="font-editorial text-3xl font-semibold text-[#292D29]">
          Sample Reports
        </h1>
        <p className="mt-1.5 text-sm text-[#77756D]">
          Examine two complete synthetic demonstration records, their structured inputs, verification results, and final reports.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded bg-[#8C3B32]/10 border border-[#8C3B32]/30 text-xs text-[#8C3B32]">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[#77756D]">Loading demonstration samples...</p>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {samples.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedId(s.id)}
                className={`text-left p-5 rounded-md border transition-colors cursor-pointer ${
                  s.id === selectedId
                    ? 'bg-[#FFFDF8] border-[#344A3D] ring-1 ring-[#344A3D]/20'
                    : 'bg-[#FFFDF8]/60 border-[#DED8CC] hover:bg-[#EFEAE0]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-medium text-[#B49A68]">
                    <BookOpen className="w-3.5 h-3.5" />
                    Demonstration Data
                  </span>
                  <StatusBadge status={s.verification_status} />
                </div>
                <h2 className="font-editorial text-lg font-semibold text-[#292D29]">{s.title}</h2>
                <p className="text-xs text-[#77756D] mt-1">{s.selected_prompt_name}</p>
              </button>
            ))}
          </div>

          {current && (
            <div className="bg-[#FFFDF8] border border-[#DED8CC] rounded-md p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#DED8CC]">
                <div>
                  <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-[#B49A68]/15 text-[#7A6234] border border-[#B49A68]/40 mb-1">
                    {current.demonstration_notice}
                  </span>
                  <h3 className="font-editorial text-xl font-semibold text-[#292D29]">
                    {current.title}
                  </h3>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['original', 'Original Input'],
                      ['structured', 'Structured Info'],
                      ['prompt', 'Selected Prompt'],
                      ['generated', 'Generated Report'],
                      ['verification', 'Verification'],
                      ['final', 'Final Report'],
                    ] as Array<[SampleTab, string]>
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveTab(key)}
                      className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer ${
                        activeTab === key
                          ? 'bg-[#344A3D] text-[#FFFDF8]'
                          : 'bg-[#EFEAE0] text-[#292D29] hover:bg-[#E2DDD1]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {activeTab === 'original' && (
                <pre className="whitespace-pre-wrap text-xs bg-[#F7F5EF] p-4 rounded border border-[#DED8CC] leading-relaxed font-sans">
                  {current.original_input}
                </pre>
              )}

              {activeTab === 'structured' && (
                <pre className="whitespace-pre-wrap text-xs bg-[#F7F5EF] p-4 rounded border border-[#DED8CC] font-mono overflow-x-auto">
                  {JSON.stringify(current.structured_data, null, 2)}
                </pre>
              )}

              {activeTab === 'prompt' && (
                <div className="p-4 rounded bg-[#F7F5EF] border border-[#DED8CC] text-sm space-y-1">
                  <p className="font-semibold text-[#292D29]">{current.selected_prompt_name}</p>
                  <p className="text-xs text-[#77756D]">
                    Prompt ID: {current.selected_prompt_id.toUpperCase()}
                  </p>
                </div>
              )}

              {(activeTab === 'generated' || activeTab === 'final') && (
                <pre className="whitespace-pre-wrap text-sm bg-[#F7F5EF] p-6 rounded border border-[#DED8CC] leading-relaxed font-sans">
                  {activeTab === 'generated' ? current.generated_report : current.final_report}
                </pre>
              )}

              {activeTab === 'verification' && (
                <div className="space-y-2.5">
                  {current.verification_checks.map((chk, idx) => (
                    <div key={idx} className="p-3.5 rounded border border-[#DED8CC] bg-[#F7F5EF]/60 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#292D29]">{chk.check_type}</span>
                        <StatusBadge status={chk.result} />
                      </div>
                      <p className="text-[#77756D]">{chk.explanation}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
