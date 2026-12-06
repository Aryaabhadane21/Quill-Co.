import React, { useState } from 'react'
import {
  LayoutDashboard,
  FilePlus2,
  FolderOpen,
  Sparkles,
  ShieldCheck,
  BookOpen,
  Settings,
  Menu,
  X,
} from 'lucide-react'

export type NavKey =
  | 'overview'
  | 'create'
  | 'reports'
  | 'prompts'
  | 'verification'
  | 'samples'
  | 'settings'
  | 'preview'

interface LayoutProps {
  activeNav: NavKey
  onNavigate: (nav: NavKey) => void
  children: React.ReactNode
}

const NAV_ITEMS: Array<{ key: NavKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'create', label: 'Create Report', icon: FilePlus2 },
  { key: 'reports', label: 'My Reports', icon: FolderOpen },
  { key: 'prompts', label: 'Prompt Studio', icon: Sparkles },
  { key: 'verification', label: 'Verification', icon: ShieldCheck },
  { key: 'samples', label: 'Sample Reports', icon: BookOpen },
  { key: 'settings', label: 'Settings', icon: Settings },
]

export const Layout: React.FC<LayoutProps> = ({ activeNav, onNavigate, children }) => {
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleNav = (key: NavKey) => {
    onNavigate(key)
    setMobileOpen(false)
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#EFEAE0] border-r border-[#DED8CC] px-5 py-7">
      <div>
        {/* Brand Wordmark */}
        <div className="px-2 pb-7 border-b border-[#DED8CC]">
          <div className="flex items-center gap-2.5">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#344A3D"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z" />
              <line x1="16" y1="8" x2="2" y2="22" />
              <line x1="17.5" y1="15" x2="9" y2="15" />
            </svg>
            <span className="font-editorial text-xl font-semibold tracking-tight text-[#292D29]">
              Quill &amp; Co.
            </span>
          </div>
          <p className="mt-1.5 text-[11px] leading-snug text-[#77756D]">
            Thoughtfully documented. Professionally presented.
          </p>
        </div>

        {/* Navigation */}
        <nav className="mt-6 space-y-1" aria-label="Primary Navigation">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const isActive = activeNav === key || (activeNav === 'preview' && key === 'reports')
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleNav(key)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors text-left ${
                  isActive
                    ? 'bg-[#344A3D] text-[#FFFDF8]'
                    : 'text-[#292D29] hover:bg-[#E5DFD3]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#B49A68]' : 'text-[#77756D]'}`} />
                <span>{label}</span>
              </button>
            )
          })}
        </nav>
      </div>

      {/* Editorial Footer Note */}
      <div className="px-2 pt-5 border-t border-[#DED8CC]">
        <p className="text-[11px] uppercase tracking-wider text-[#B49A68] font-medium">
          Quill &amp; Co. Studio
        </p>
        <p className="mt-1 text-xs text-[#77756D] leading-relaxed">
          Editorial Documentation &amp; Prompt Verification Studio
        </p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex bg-[#F7F5EF] text-[#292D29]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 h-full shadow-xl">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/30"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Top Bar */}
        <header className="sticky top-0 z-30 bg-[#F7F5EF]/95 backdrop-blur-sm border-b border-[#DED8CC] px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden p-1.5 rounded border border-[#DED8CC] bg-[#FFFDF8] text-[#292D29]"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <span className="text-xs uppercase tracking-widest text-[#77756D] font-medium">
              Editorial Documentation Studio
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-block text-xs text-[#77756D]">
              Human review required before publication
            </span>
            <span className="w-2 h-2 rounded-full bg-[#B49A68]" aria-hidden="true" />
          </div>
        </header>

        <main className="flex-1 px-6 py-8 md:px-10 md:py-10 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
