import React, { useEffect } from 'react'
import { useTheme } from '../../contexts/ThemeContext'

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full'

interface ModalProps {
  children: React.ReactNode
  onClose?: () => void
  title?: React.ReactNode
  subtitle?: React.ReactNode
  size?: ModalSize
  className?: string
}

export default function Modal({
  children,
  onClose,
  title,
  subtitle,
  size = 'md',
  className = '',
}: ModalProps) {
  const { isDark } = useTheme()

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const sizes: Record<ModalSize, string> = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-xl',
    xl: 'max-w-3xl',
    full: 'max-w-5xl',
  }

  const bg = isDark ? '#162032' : '#FFFFFF'
  const borderCol = isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0'
  const headerBorderCol = isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0'
  const titleColor = isDark ? '#ffffff' : '#0F172A'
  const subtitleColor = isDark ? 'rgba(255,255,255,0.5)' : '#64748B'
  const closeBtnColor = isDark ? 'rgba(255,255,255,0.4)' : '#94A3B8'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in"
      style={{ background: 'rgba(0, 0, 0, 0.6)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose()
      }}
    >
      <div
        className={`w-full ${sizes[size]} rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-modal-in ${className}`}
        style={{
          background: bg,
          border: `1px solid ${borderCol}`,
          boxShadow: isDark
            ? '0 25px 50px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.06)'
            : '0 25px 50px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.04)',
        }}
      >
        {title && (
          <div
            className="flex items-start justify-between p-5 shrink-0"
            style={{ borderBottom: `1px solid ${headerBorderCol}` }}
          >
            <div>
              <h2
                className="font-semibold text-lg"
                style={{ fontFamily: 'Playfair Display, serif', color: titleColor }}
              >
                {title}
              </h2>
              {subtitle && (
                <p className="text-xs mt-1" style={{ color: subtitleColor }}>
                  {subtitle}
                </p>
              )}
            </div>
            {onClose && (
              <button
                onClick={onClose}
                className="p-1.5 rounded-xl transition-colors flex-shrink-0"
                aria-label="Close"
                style={{ color: closeBtnColor }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = isDark ? '#ffffff' : '#0F172A'
                  e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.1)' : '#F1F5F9'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = closeBtnColor
                  e.currentTarget.style.background = 'transparent'
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        )}
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  )
}
