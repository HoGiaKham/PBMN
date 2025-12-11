"use client"

import { type IconType } from "react-icons"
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
}

const colorVariants = {
  blue: {
    bg: "bg-gradient-to-br from-blue-50 to-blue-100",
    icon: "bg-blue-500 text-white",
    border: "border-blue-200",
  },
  white: {
    bg: "bg-white",
    icon: "bg-white text-black",
    border: "border-white",
  },
  green: {
    bg: "bg-gradient-to-br from-emerald-50 to-emerald-100",
    icon: "bg-emerald-500 text-white",
    border: "border-emerald-200",
  },
  orange: {
    bg: "bg-gradient-to-br from-orange-50 to-orange-100",
    icon: "bg-orange-500 text-white",
    border: "border-orange-200",
  },
  purple: {
    bg: "bg-gradient-to-br from-purple-50 to-purple-100",
    icon: "bg-purple-500 text-white",
    border: "border-purple-200",
  },
  red: {
    bg: "bg-gradient-to-br from-rose-50 to-rose-100",
    icon: "bg-rose-500 text-white",
    border: "border-rose-200",
  },
  indigo: {
    bg: "bg-gradient-to-br from-indigo-50 to-indigo-100",
    icon: "bg-indigo-500 text-white",
    border: "border-indigo-200",
  },
}

export default function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  color = "blue",
}: StatCardProps) {
  const colors = colorVariants[color]

  return (
    <div
      className={clsx(
        "rounded-lg border p-3 hover:shadow-md transition-all duration-300 hover:-translate-y-0.5",
        colors.bg,
        colors.border,
      )}
    >
      <div className="flex items-start justify-between mb-4">
        <div
          className={clsx(
            "w-12 h-12 rounded-lg shadow-md flex items-center justify-center",
            colors.icon,
          )}
        >
          <Icon size={24} />
        </div>
        {trend && (
          <div
            className={clsx(
              "px-2.5 py-1 rounded-full text-[0.7rem] font-bold",
              trend.isPositive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700",
            )}
          >
            {trend.isPositive ? "↑" : "↓"} {Math.abs(trend.value)}%
          </div>
        )}
      </div>
      <p className="text-[0.8rem] font-semibold text-gray-600 mb-1.5">{title}</p>
      <h3 className="text-3xl font-bold text-gray-800">{value}</h3>
    </div>
  )
}
