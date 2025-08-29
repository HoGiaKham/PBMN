"use client"

import React from "react"
import clsx from "clsx"

type Variant = "active" | "inactive"

interface StatusBadgeProps {
  variant: Variant
  label?: string
  className?: string
}

const variantStyles: Record<Variant, { classes: string; label: string }> = {
  active: {
    classes: "bg-green-100 border border-green-600 text-green-700",
    label: "Hoạt động",
  },
  inactive: {
    classes: "bg-gray-100 border border-gray-700 text-gray-700",
    label: "Không hoạt động",
  },
}

export default function StatusBadge({ variant, label, className }: StatusBadgeProps) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-[13px] font-semibold leading-normal",
        variantStyles[variant].classes,
        className,
      )}
    >
      {label || variantStyles[variant].label}
    </span>
  )
}
