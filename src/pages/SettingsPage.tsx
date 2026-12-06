import React, { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import { api, AppSettings } from '../services/api'

export const SettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.getSettings()
      .then(setSettings)
      .catch((err) => setError(err.message))
  }, [])

  const handleSave = async () => {
    if (!settings) return
    setSaving(true)
    setMsg(null)
    setError(null)
    try {
      const updated = await api.updateSettings({
        organisation_name: settings.organisation_name,
        default_prompt_id: settings.default_prompt_id,
        default_tone: settings.default_tone,
        include_fact_tags: settings.include_fact_tags,
        auto_generate_pdf: settings.auto_generate_pdf,
      })
      setSettings(updated)
      setMsg('Preferences saved.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="pb-5 border-b border-[#DED8CC]">
        <p className="text-xs uppercase tracking-widest text-[#B49A68] font-medium mb-1">
          Workspace Configuration
        </p>
        <h1 className="font-editorial text-3xl font-semibold text-[#292D29]">
          Settings
        </h1>
        <p className="mt-1.5 text-sm text-[#77756D]">
          Manage organisation defaults, AI provider status, and local storage preferences.
        </p>
      </div>

      {msg && (
        <div className="p-3 rounded bg-[#344A3D]/10 border border-[#344A3D]/25 text-xs text-[#344A3D]">
          {msg}
        </div>
      )}
      {error && (
        <div className="p-3 rounded bg-[#8C3B32]/10 border border-[#8C3B32]/30 text-xs text-[#8C3B32]">
          {error}
        </div>
      )}

      {settings && (
        <div className="space-y-6">
          <section className="bg-[#FFFDF8] border border-[#DED8CC] rounded-md p-6 space-y-4">
            <h2 className="font-editorial text-lg font-semibold text-[#292D29]">
              Editorial Preferences
            </h2>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#77756D] mb-1">
                Organisation Name
              </label>
              <input
                type="text"
                value={settings.organisation_name}
                onChange={(e) => setSettings({ ...settings, organisation_name: e.target.value })}
                className="w-full px-3 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#77756D] mb-1">
                  Default Prompt Strategy
                </label>
                <select
                  value={settings.default_prompt_id}
                  onChange={(e) => setSettings({ ...settings, default_prompt_id: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-sm"
                >
                  <option value="p1">Prompt 01 — The Essential</option>
                  <option value="p2">Prompt 02 — The Editor</option>
                  <option value="p3">Prompt 03 — The Verified</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#77756D] mb-1">
                  Default Formatting Tone
                </label>
                <input
                  type="text"
                  value={settings.default_tone}
                  onChange={(e) => setSettings({ ...settings, default_tone: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-[#DED8CC] bg-[#F7F5EF] text-sm"
                />
              </div>
            </div>
            <div className="pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#344A3D] text-[#FFFDF8] text-xs font-medium hover:bg-[#293B30] cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
