import React from 'react'

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'neutral' | 'pink'

interface Props {
  children: React.ReactNode
  variant?: BadgeVariant
  dot?: boolean
  className?: string
  style?: React.CSSProperties
}

export default function Badge({ children, variant = 'neutral', dot = false, className = '', style }: Props) {
  const variants: Record<BadgeVariant, string> = {
    success: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    warning: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    danger: 'bg-red-500/10 text-red-400 border-red-500/20',
    info: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
    purple: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    neutral: 'bg-white/10 text-white/70 border-white/15',
    pink: 'bg-[#E11D6A]/10 text-[#E11D6A] border-[#E11D6A]/20',
  }

  const dots: Record<BadgeVariant, string> = {
    success: 'bg-emerald-400',
    warning: 'bg-amber-400',
    danger: 'bg-red-400',
    info: 'bg-cyan-400',
    purple: 'bg-purple-400',
    neutral: 'bg-white/50',
    pink: 'bg-[#E11D6A]',
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full border ${variants[variant]} ${className}`}
      style={style}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${dots[variant]}`} />}
      {children}
    </span>
  )
}

