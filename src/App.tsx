import { useState } from 'react'
import { Layout, NavKey } from './components/Layout'
import { OverviewPage } from './pages/OverviewPage'
import { CreateReportPage } from './pages/CreateReportPage'
import { ReportPreviewPage } from './pages/ReportPreviewPage'
import { PromptStudioPage } from './pages/PromptStudioPage'
import { VerificationPage } from './pages/VerificationPage'
import { MyReportsPage } from './pages/MyReportsPage'
import { SampleReportsPage } from './pages/SampleReportsPage'
import { SettingsPage } from './pages/SettingsPage'
import { api, ReportDetail } from './services/api'

export function App() {
  const [activeNav, setActiveNav] = useState<NavKey>('overview')
  const [activeReport, setActiveReport] = useState<ReportDetail | null>(null)
  const [loadingReport, setLoadingReport] = useState(false)

  const handleOpenReport = async (reportId: number) => {
    setLoadingReport(true)
    try {
      const detail = await api.getReport(reportId)
      setActiveReport(detail)
      setActiveNav('preview')
    } catch {
      setActiveNav('reports')
    } finally {
      setLoadingReport(false)
    }
  }

  return (
    <Layout activeNav={activeNav} onNavigate={setActiveNav}>
      {loadingReport ? (
        <div className="py-16 text-center text-sm text-[#77756D]">Loading report document...</div>
      ) : activeNav === 'overview' ? (
        <OverviewPage onNavigate={setActiveNav} onOpenReport={handleOpenReport} />
      ) : activeNav === 'create' ? (
        <CreateReportPage
          onReportCreated={(rep) => {
            setActiveReport(rep)
            setActiveNav('preview')
          }}
        />
      ) : activeNav === 'preview' && activeReport ? (
        <ReportPreviewPage
          report={activeReport}
          onUpdate={setActiveReport}
          onBack={() => setActiveNav('reports')}
        />
      ) : activeNav === 'reports' ? (
        <MyReportsPage onOpenReport={handleOpenReport} />
      ) : activeNav === 'prompts' ? (
        <PromptStudioPage />
      ) : activeNav === 'verification' ? (
        <VerificationPage />
      ) : activeNav === 'samples' ? (
        <SampleReportsPage />
      ) : (
        <SettingsPage />
      )}
    </Layout>
  )
}

export default App
