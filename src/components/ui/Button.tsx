import React from 'react'
import { useTheme } from '../../contexts/ThemeContext'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success'
export type ButtonSize = 'sm' | 'md' | 'lg'

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  fullWidth?: boolean
  icon?: React.ReactNode
}

export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  icon,
  className = '',
  children,
  disabled,
  style,
  ...rest
}: Props) {
  const { isDark } = useTheme()

  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 cursor-pointer select-none active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none disabled:transform-none'

  const sizes: Record<ButtonSize, string> = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2.5 text-sm rounded-xl',
    lg: 'px-5 py-3 text-base rounded-xl',
  }

  const variantStyles: Record<ButtonVariant, React.CSSProperties> = {
    primary: {
      background: 'linear-gradient(135deg, #E11D6A 0%, #B91558 100%)',
      color: '#ffffff',
      boxShadow: '0 4px 16px rgba(225,29,106,0.35)',
    },
    secondary: {
      background: isDark ? 'rgba(255,255,255,0.1)' : '#F1F5F9',
      color: isDark ? '#ffffff' : '#0F172A',
      border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0'}`,
    },
    outline: {
      background: 'transparent',
      color: isDark ? 'rgba(255,255,255,0.8)' : '#475569',
      border: `1px solid ${isDark ? 'rgba(255,255,255,0.2)' : '#CBD5E1'}`,
    },
    ghost: {
      background: 'transparent',
      color: isDark ? 'rgba(255,255,255,0.7)' : '#64748B',
      border: '1px solid transparent',
    },
    danger: {
      background: 'rgba(220,38,38,0.9)',
      color: '#ffffff',
      border: '1px solid rgba(239,68,68,0.3)',
      boxShadow: '0 4px 12px rgba(239,68,68,0.2)',
    },
    success: {
      background: 'rgba(5,150,105,0.9)',
      color: '#ffffff',
      border: '1px solid rgba(16,185,129,0.3)',
      boxShadow: '0 4px 12px rgba(16,185,129,0.2)',
    },
  }

  return (
    <button
      className={`${base} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      disabled={disabled || loading}
      style={{ ...variantStyles[variant], ...style }}
      {...rest}
    >
      {loading ? (
        <svg className="animate-spin" width="16" height="16" fill="none" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.25" />
          <path d="M22 12a10 10 0 01-10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      ) : icon ? (
        <span className="shrink-0 flex items-center">{icon}</span>
      ) : null}
      {children && <span>{children}</span>}
    </button>
  )
}
