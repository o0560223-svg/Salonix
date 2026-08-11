import React from 'react'
import { useTheme } from '../../contexts/ThemeContext'

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  helperText?: string
  options?: Array<{ value: string | number; label: string }>
}

export default function Select({
  label,
  error,
  helperText,
  options,
  children,
  className = '',
  id,
  disabled,
  ...rest
}: SelectProps) {
  const { isDark } = useTheme()
  const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined)
  const optBg = isDark ? '#162032' : '#FFFFFF'

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={selectId}
          className="block mb-1.5 text-xs font-semibold"
          style={{ color: isDark ? 'rgba(255,255,255,0.7)' : '#475569' }}
        >
          {label}
        </label>
      )}
      <select
        id={selectId}
        disabled={disabled}
        className={`input-field w-full rounded-xl px-4 py-3 text-sm cursor-pointer transition-all ${
          error ? 'border-red-500/60' : ''
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
        style={{
          background: isDark ? 'rgba(255,255,255,0.04)' : '#FFFFFF',
          border: error
            ? '1px solid rgba(239,68,68,0.6)'
            : `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#CBD5E1'}`,
          color: isDark ? '#ffffff' : '#0F172A',
        }}
        {...rest}
      >
        {options
          ? options.map((opt) => (
              <option key={opt.value} value={opt.value} style={{ background: optBg, color: isDark ? '#ffffff' : '#0F172A' }}>
                {opt.label}
              </option>
            ))
          : children}
      </select>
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
