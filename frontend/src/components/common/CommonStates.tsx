"use client"

import { type ReactNode } from "react"

interface EmptyStateProps {
  title: string
  subtitle?: string
  icon?: ReactNode
  className?: string
}

export function EmptyState({ title, subtitle, icon, className = "" }: EmptyStateProps) {
  const defaultIcon = (
    <svg
      className="w-16 h-16 mx-auto"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
      />
    </svg>
  )

  return (
    <div className={`h-screen-minus-header flex items-center justify-center ${className}`}>
      <div className="text-center px-4">
        <div className="text-slate-400 mb-2">{icon || defaultIcon}</div>
        <h3 className="text-lg font-semibold text-slate-900 mb-2">{title}</h3>
        {subtitle && <p className="text-sm text-slate-600 max-w-md">{subtitle}</p>}
      </div>
    </div>
  )
}
