export interface ActivityItem {
  name: string
  description: string
  duration?: string
  notes?: string
}

export interface UploadedSourceMeta {
  filename: string
  file_type: string
  size_bytes: number
  extracted_summary: string
  raw_preview?: string
}

export interface EventPayload {
  event_name: string
  event_type: string
  event_date: string
  end_date?: string
  event_location?: string
  organiser?: string
  registered_participants?: number
  actual_attendance: number
  objectives: string[]
  activities: ActivityItem[]
  feedback: string[]
  outcomes: string[]
  supporting_notes?: string
  observations?: string
  discussions?: string
  additional_details?: string
  uploaded_sources: UploadedSourceMeta[]
}

export interface VerificationRecord {
  id: number
  report_id: number
  check_type: string
  result: 'Verified' | 'Warning' | 'Needs Review'
  explanation: string
  source_value?: string
  generated_value?: string
  verified_at: string
}

export interface ReportSummary {
  id: number
  event_id: number
  report_title: string
  event_name: string
  event_type: string
  event_date: string
  selected_prompt_id: string
  generation_mode: string
  status: string
  verification_status: string
  has_pdf: boolean
  created_at: string
  updated_at: string
}

export interface ReportDetail {
  id: number
  event_id: number
  report_title: string
  generated_content: string
  sections_json: Record<string, string>
  selected_prompt_id: string
  prompt_version: string
  generation_mode: string
  status: string
  verification_status: string
  missing_warnings: string[]
  pdf_path?: string
  created_at: string
  updated_at: string
  event?: EventPayload & { id: number; created_at: string }
  verification_records: VerificationRecord[]
}

export interface DashboardStats {
  total_reports: number
  reports_this_month: number
  pending_reviews: number
  verified_reports: number
  recent_reports: ReportSummary[]
}

export interface PromptTemplate {
  id: string
  name: string
  subtitle: string
  description: string
  content: string
  version: string
  created_at: string
  updated_at: string
}

export interface PromptRubricScores {
  completeness: number
  factual_accuracy: number
  date_accuracy: number
  numerical_accuracy: number
  clarity: number
  professional_tone: number
  structure: number
  summary_quality: number
  recommendation_relevance: number
  unsupported_claims: number
  total_score: number
  max_score: number
}

export interface PromptCompareItem {
  prompt_id: string
  prompt_name: string
  generation_mode: string
  elapsed_seconds: number
  generated_content: string
  verification_status: string
  issues: string[]
  unsupported_numbers: string[]
  missing_sections: string[]
  rubric: PromptRubricScores
}

export interface PromptCompareResponse {
  event_name: string
  results: PromptCompareItem[]
  recommended_prompt_id: string
  recommendation_reason: string
}

export interface VerificationRunResponse {
  report_id: number
  overall_status: string
  verified_count: number
  warning_count: number
  needs_review_count: number
  records: VerificationRecord[]
}

export interface SampleReport {
  id: string
  is_demonstration: boolean
  demonstration_notice: string
  title: string
  selected_prompt_id: string
  selected_prompt_name: string
  original_input: string
  structured_data: Record<string, unknown>
  generated_report: string
  verification_status: string
  verification_checks: Array<{
    check_type: string
    result: string
    explanation: string
    source_value?: string
    generated_value?: string
  }>
  final_report: string
}

export interface AppSettings {
  organisation_name: string
  default_prompt_id: string
  default_tone: string
  include_fact_tags: boolean
  auto_generate_pdf: boolean
  ai_configured: boolean
  ai_provider: string
  ai_model: string
  storage_location: string
  app_version: string
  privacy_notice: string
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  })
  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const body = await res.json()
      if (body?.detail) message = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail)
    } catch {
      // ignore parse failure
    }
    throw new Error(message)
  }
  return res.json() as Promise<T>
}

export const api = {
  getStats: () => request<DashboardStats>('/api/reports/stats'),
  listReports: (params?: { search?: string; status?: string; verification_status?: string }) => {
    const qs = new URLSearchParams()
    if (params?.search) qs.set('search', params.search)
    if (params?.status) qs.set('status', params.status)
    if (params?.verification_status) qs.set('verification_status', params.verification_status)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return request<ReportSummary[]>(`/api/reports${suffix}`)
  },
  getReport: (id: number) => request<ReportDetail>(`/api/reports/${id}`),
  generateReport: (event: EventPayload, prompt_id: string, save_as_draft = false) =>
    request<ReportDetail>('/api/reports/generate', {
      method: 'POST',
      body: JSON.stringify({ event, prompt_id, save_as_draft }),
    }),
  updateReport: (id: number, payload: { report_title?: string; sections_json?: Record<string, string>; status?: string }) =>
    request<ReportDetail>(`/api/reports/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  regenerateSection: (id: number, section_key: string, instructions = '') =>
    request<ReportDetail>(`/api/reports/${id}/regenerate-section`, {
      method: 'POST',
      body: JSON.stringify({ section_key, instructions }),
    }),
  deleteReport: (id: number) =>
    request<{ deleted: boolean }>(`/api/reports/${id}`, { method: 'DELETE' }),
  uploadSourceFile: async (file: File): Promise<UploadedSourceMeta> => {
    const formData = new FormData()
    formData.append('file', file)
    const res = await fetch('/api/reports/upload', { method: 'POST', body: formData })
    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      throw new Error(body?.detail || `Upload failed (${res.status})`)
    }
    return res.json()
  },
  getPdfUrl: (id: number) => `/api/reports/${id}/pdf`,

  listPrompts: () => request<PromptTemplate[]>('/api/prompts'),
  updatePrompt: (id: string, payload: Partial<PromptTemplate>) =>
    request<PromptTemplate>(`/api/prompts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  comparePrompts: (event: EventPayload, prompt_ids = ['p1', 'p2', 'p3']) =>
    request<PromptCompareResponse>('/api/prompts/compare', {
      method: 'POST',
      body: JSON.stringify({ event, prompt_ids }),
    }),

  runVerification: (reportId: number) =>
    request<VerificationRunResponse>(`/api/verification/${reportId}`, { method: 'POST' }),
  getVerification: (reportId: number) =>
    request<VerificationRunResponse>(`/api/verification/${reportId}`),

  listSamples: () => request<SampleReport[]>('/api/samples'),
  getSettings: () => request<AppSettings>('/api/settings'),
  updateSettings: (payload: {
    organisation_name: string
    default_prompt_id: string
    default_tone: string
    include_fact_tags: boolean
    auto_generate_pdf: boolean
  }) =>
    request<AppSettings>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
}
