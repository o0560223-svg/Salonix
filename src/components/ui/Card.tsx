import React from 'react'
import { useTheme } from '../../contexts/ThemeContext'

interface CardProps {
  children: React.ReactNode
  className?: string
  hoverEffect?: boolean
  onClick?: () => void
  style?: React.CSSProperties
}

export default function Card({ children, className = '', hoverEffect = false, onClick, style }: CardProps) {
  const { isDark } = useTheme()

  return (
    <div
      onClick={onClick}
      className={`rounded-2xl p-5 transition-all duration-200 ${
        hoverEffect ? 'hover:-translate-y-0.5 cursor-pointer' : ''
      } ${className}`}
      style={{
        background: isDark ? '#162032' : '#FFFFFF',
        border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0'}`,
        boxShadow: isDark
          ? hoverEffect ? '0 4px 24px rgba(0,0,0,0.25)' : 'none'
          : hoverEffect ? '0 4px 24px rgba(0,0,0,0.08)' : '0 1px 4px rgba(0,0,0,0.04)',
        ...style,
      }}
    >
      {children}
    </div>
  )
}

export function CardHeader({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const { isDark } = useTheme()
  return (
    <div
      className={`mb-4 pb-3 flex items-center justify-between gap-3 ${className}`}
      style={{ borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#E2E8F0'}` }}
    >
      {children}
    </div>
  )
}

export function CardTitle({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const { isDark } = useTheme()
  return (
    <h3
      className={`font-semibold text-base leading-tight ${className}`}
      style={{ color: isDark ? '#ffffff' : '#0F172A' }}
    >
      {children}
    </h3>
  )
}

export function CardDescription({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const { isDark } = useTheme()
  return (
    <p
      className={`text-xs mt-1 ${className}`}
      style={{ color: isDark ? 'rgba(255,255,255,0.5)' : '#64748B' }}
    >
      {children}
    </p>
  )
}

export function CardContent({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={className}>{children}</div>
}

export function CardFooter({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const { isDark } = useTheme()
  return (
    <div
      className={`mt-4 pt-3 flex items-center justify-between gap-3 ${className}`}
      style={{ borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#E2E8F0'}` }}
    >
      {children}
    </div>
  )
}
