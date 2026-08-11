import React from 'react'
import { useTheme } from '../../contexts/ThemeContext'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
  icon?: React.ReactNode
  fullWidth?: boolean
}

export default function Input({
  label,
  error,
  helperText,
  icon,
  fullWidth = true,
  className = '',
  id,
  disabled,
  ...rest
}: InputProps) {
  const { isDark } = useTheme()
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined)

  return (
    <div className={`${fullWidth ? 'w-full' : ''}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="block mb-1.5 text-xs font-semibold"
          style={{ color: isDark ? 'rgba(255,255,255,0.7)' : '#475569' }}
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {icon && (
          <div
            className="absolute left-3.5 rtl:left-auto rtl:right-3.5 pointer-events-none"
            style={{ color: isDark ? 'rgba(255,255,255,0.4)' : '#94A3B8' }}
          >
            {icon}
          </div>
        )}
        <input
          id={inputId}
          disabled={disabled}
          className={`input-field w-full rounded-xl px-4 py-3 text-sm transition-all ${
            icon ? 'pl-10 rtl:pl-4 rtl:pr-10' : ''
          } ${error ? 'border-red-500/60 focus:border-red-500' : ''} ${
            disabled ? 'opacity-50 cursor-not-allowed' : ''
          } ${className}`}
          style={{
            background: isDark ? 'rgba(255,255,255,0.04)' : '#FFFFFF',
            border: error
              ? '1px solid rgba(239,68,68,0.6)'
              : `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#CBD5E1'}`,
            color: isDark ? '#ffffff' : '#0F172A',
          }}
          {...rest}
        />
      </div>
      {error ? (
        <p className="mt-1.5 text-xs text-red-400 font-medium">{error}</p>
      ) : helperText ? (
        <p className="mt-1.5 text-xs" style={{ color: isDark ? 'rgba(255,255,255,0.4)' : '#94A3B8' }}>
          {helperText}
        </p>
      ) : null}
    </div>
  )
}
