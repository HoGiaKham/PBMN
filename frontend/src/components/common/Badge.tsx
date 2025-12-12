"use client"

import React from "react"
import clsx from "clsx"

interface BadgeProps {
  children: React.ReactNode
  /** Color classes: bg-{color}-50 text-{color}-700 ring-1 ring-{color}-200 */
  colorClasses: string
  /** Optional className để override các class mặc định (rounded-full, px, py, text size, etc.) */
  className?: string
}

export default function Badge({ children, colorClasses, className }: BadgeProps) {
  return (
    <span
      className={clsx(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-[0.72rem] font-semibold",
        colorClasses,
        className, // className được đặt sau để có thể override các class mặc định
      )}
    >
      {children}
    </span>
  )
}
