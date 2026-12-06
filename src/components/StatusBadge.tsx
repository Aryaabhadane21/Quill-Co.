import React from 'react'
import { CheckCircle2, AlertTriangle, AlertCircle, FileText } from 'lucide-react'

interface StatusBadgeProps {
  status: string
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const s = status.toLowerCase()
  if (s === 'verified') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-medium bg-[#344A3D]/10 text-[#344A3D] border border-[#344A3D]/25">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Verified
      </span>
    )
  }
  if (s === 'warning') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-medium bg-[#B49A68]/15 text-[#7A6234] border border-[#B49A68]/40">
        <AlertTriangle className="w-3.5 h-3.5" />
        Warning
      </span>
    )
  }
  if (s === 'needs review') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-medium bg-[#8C3B32]/10 text-[#8C3B32] border border-[#8C3B32]/30">
        <AlertCircle className="w-3.5 h-3.5" />
        Needs Review
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-medium bg-[#EFEAE0] text-[#77756D] border border-[#DED8CC]">
      <FileText className="w-3.5 h-3.5" />
      {status}
    </span>
  )
}
