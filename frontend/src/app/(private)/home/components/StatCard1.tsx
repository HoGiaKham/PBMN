"use client"

import { IconType } from "react-icons"
import clsx from "clsx"

interface StatCardProps {
  title: string
  value: string | number
  icon: IconType
  trend?: {
    value: number
    isPositive: boolean
  }
  color?: "blue" | "green" | "orange" | "purple" | "red" | "indigo" | "white"
  previousLabel?: string
  previousValue?: string | number
}

type ColorVariantKey = NonNullable<StatCardProps["color"]>

const colorVariants: Record<
  ColorVariantKey,
  {
    card: string
    label: string
    icon: string
    halo: string
  }
> = {
  blue: {
    card: "bg-gradient-to-br from-blue-50/80 via-white to-blue-100/70 border-blue-200/70",
    label: "text-blue-600",
    icon: "bg-gradient-to-br from-blue-500 via-blue-500 to-blue-600 text-white",
    halo: "bg-blue-400/35",
  },
  white: {
    card: "bg-white border-slate-200",
    label: "text-slate-600",
    icon: "bg-gradient-to-br from-slate-100 via-white to-slate-50 text-slate-700",
    halo: "bg-slate-200/40",
  },
  green: {
    card: "bg-gradient-to-br from-emerald-50/80 via-white to-emerald-100/70 border-emerald-200/70",
    label: "text-emerald-600",
    icon: "bg-gradient-to-br from-emerald-500 via-emerald-500 to-emerald-600 text-white",
    halo: "bg-emerald-400/30",
  },
  orange: {
    card: "bg-gradient-to-br from-orange-50/80 via-white to-orange-100/70 border-orange-200/70",
    label: "text-orange-600",
    icon: "bg-gradient-to-br from-orange-500 via-orange-500 to-orange-600 text-white",
    halo: "bg-orange-400/30",
  },
  purple: {
    card: "bg-gradient-to-br from-purple-50/80 via-white to-purple-100/70 border-purple-200/70",
    label: "text-purple-600",
    icon: "bg-gradient-to-br from-purple-500 via-purple-500 to-purple-600 text-white",
    halo: "bg-purple-400/30",
  },
  red: {
    card: "bg-gradient-to-br from-rose-50/80 via-white to-rose-100/70 border-rose-200/70",
    label: "text-rose-600",
    icon: "bg-gradient-to-br from-rose-500 via-rose-500 to-rose-600 text-white",
    halo: "bg-rose-400/30",
  },
  indigo: {
    card: "bg-gradient-to-br from-indigo-50/80 via-white to-indigo-100/70 border-indigo-200/70",
    label: "text-indigo-600",
    icon: "bg-gradient-to-br from-indigo-500 via-indigo-500 to-indigo-600 text-white",
    halo: "bg-indigo-400/30",
  },
}

export default function StatCard1({
  title,
  value,
  icon: Icon,
  trend,
  color = "blue",
  previousLabel,
  previousValue,
}: StatCardProps) {
  const colors = colorVariants[color]

  return (
    <div
      className={clsx(
        "group relative overflow-hidden rounded-2xl border p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg",
        colors.card,
      )}
    >
      <div className="pointer-events-none absolute inset-0">
        <div
          className={clsx(
            "absolute -top-8 -right-12 h-32 w-32 rounded-full blur-3xl opacity-50 transition-opacity duration-300 group-hover:opacity-70",
            colors.halo,
          )}
        />
      </div>

      <div className="mb-5 flex items-center gap-3">
        <div className="relative">
          <div
            className={clsx(
              "absolute inset-0 scale-110 rounded-xl blur-xl opacity-60 transition-opacity duration-300 group-hover:opacity-90",
              colors.halo,
            )}
          />
          <div
            className={clsx(
              "relative z-10 flex h-12 w-12 items-center justify-center rounded-xl shadow-lg shadow-black/10 transition-transform duration-300 group-hover:scale-105",
              colors.icon,
            )}
          >
            <Icon size={24} />
          </div>
        </div>
        <p className={clsx("text-sm font-semibold", colors.label)}>{title}</p>
      </div>

      <h3 className="text-3xl font-bold text-gray-900">{value}</h3>

      {previousLabel && previousValue !== undefined && previousValue !== null && (
        <div className="mt-3 text-xs uppercase tracking-wide text-gray-500">
          {previousLabel}
          <span className="ml-2 text-base font-semibold text-gray-800 normal-case">
            {previousValue}
          </span>
        </div>
      )}

      {trend && (
        <div className="mt-4 flex items-center gap-2 text-[0.72rem] text-gray-500">
          <span
            className={clsx(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold",
              trend.isPositive
                ? "bg-emerald-100 text-emerald-700"
                : "bg-rose-100 text-rose-700",
            )}
          >
            {trend.isPositive ? "↑" : "↓"}
            {" "}
            {Math.abs(trend.value).toFixed(1).replace(/\.0$/, "")}%
          </span>
          <span>So với kỳ trước</span>
        </div>
      )}
    </div>
  )
}
