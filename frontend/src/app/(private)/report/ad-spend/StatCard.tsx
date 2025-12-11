"use client"

import type { IconType } from "react-icons"
import clsx from "clsx"
import { IoCaretDown, IoCaretUp } from "react-icons/io5"

interface StatCardProps {
  title: string
  value: string | number
  icon: IconType
  primaryLabel?: string
  primaryValue?: string | number
  secondaryLabel?: string
  secondaryValue?: { value: number; isPositive: boolean } | undefined
  description?: string
  color?: "blue" | "indigo" | "emerald"
  className?: string
}

const colorStyles: Record<
  NonNullable<StatCardProps["color"]>,
  { card: string; icon: string; accent: string }
> = {
  blue: {
    card: "bg-gradient-to-br from-blue-600 via-blue-500 to-blue-600 text-white",
    icon: "bg-white/15 text-white",
    accent: "text-blue-100",
  },
  indigo: {
    card: "bg-gradient-to-br from-indigo-600 via-indigo-500 to-indigo-600 text-white",
    icon: "bg-white/15 text-white",
    accent: "text-indigo-100",
  },
  emerald: {
    card: "bg-gradient-to-br from-emerald-600 via-emerald-500 to-emerald-600 text-white",
    icon: "bg-white/15 text-white",
    accent: "text-emerald-100",
  },
}

export default function StatCard({
  title,
  value,
  icon: Icon,
  primaryLabel,
  primaryValue,
  secondaryLabel,
  secondaryValue,
  description,
  color = "blue",
  className,
}: StatCardProps) {
  const colors = colorStyles[color]

  return (
    <div
      className={clsx(
        "relative flex flex-col justify-between overflow-hidden rounded-lg p-5 shadow-lg h-[250px]",
        colors.card,
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-10 -right-14 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
      </div>

      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-white/90">{title}</p>
          <h2 className="text-3xl font-bold tracking-tight">{value}</h2>
          {description && <p className="text-sm text-white">{description}</p>}
        </div>
        <div
          className={clsx("flex h-12 w-12 items-center justify-center rounded-full", colors.icon)}
        >
          <Icon size={26} />
        </div>
      </div>

      {(primaryLabel || secondaryLabel) && (
        <div className="mt-6 grid grid-cols-1 gap-3 text-sm text-white/90">
          {primaryLabel && (
            <div className="flex items-center justify-between rounded-md border border-white/20 bg-white/10 px-3 py-2">
              <span className="uppercase tracking-wide text-xs text-white">{primaryLabel}</span>
              <span className="font-semibold text-white">{primaryValue}</span>
            </div>
          )}
          {secondaryLabel && (
            <div className="flex items-center justify-between rounded-md border border-white/10 bg-white/5 px-3 py-2">
              <span className="uppercase tracking-wide text-xs text-white/90">
                {secondaryLabel}
              </span>
              <span className="font-medium text-white/90 flex gap-1 items-center">
                {secondaryValue?.isPositive ? <IoCaretUp /> : <IoCaretDown />}
                {secondaryValue?.value.toFixed(1)}%
              </span>
            </div>
          )}
        </div>
      )}

      <div className="mt-6 text-xs uppercase tracking-wide text-white">Tổng quan chi tiêu</div>
    </div>
  )
}
