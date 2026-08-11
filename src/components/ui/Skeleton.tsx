import React from 'react'

interface SkeletonProps {
  className?: string
  height?: string | number
  width?: string | number
  rounded?: string
}

export default function Skeleton({
  className = '',
  height,
  width,
  rounded = 'rounded-xl',
}: SkeletonProps) {
  return (
    <div
      className={`skeleton-loader ${rounded} ${className}`}
      style={{
        height: height !== undefined ? height : undefined,
        width: width !== undefined ? width : undefined,
      }}
    />
  )
}

export function SkeletonCard() {
  return (
    <div className="rounded-2xl bg-[#162032] border border-white/8 p-5 space-y-3">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-3 w-1/2" />
    </div>
  )
}

export function SkeletonTableRows({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-6 w-16" />
        </div>
      ))}
    </div>
  )
}
