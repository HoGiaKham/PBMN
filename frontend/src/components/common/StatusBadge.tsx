"use client"

import React from "react"
import clsx from "clsx"

type Variant = "active" | "inactive" | "failed"

interface StatusBadgeProps {
  variant: Variant
  label?: string
  className?: string
}

const variantStyles: Record<Variant, { classes: string; label: string }> = {
  active: {
    classes: "bg-green-100 border border-green-700 text-green-800",
    label: "Hoạt động",
  },
  inactive: {
    classes: "bg-slate-50 border border-line text-slate-700",
    label: "Không hoạt động",
  },
  failed: {
    classes: "bg-red-100 border border-red-700 text-red-800",
    label: "Lỗi",
  },
}

export default function StatusBadge({ variant, label, className }: StatusBadgeProps) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold leading-normal text-[0.75rem]",
        variantStyles[variant].classes,
        className,
      )}
    >
      {label || variantStyles[variant].label}
    </span>
  )
}
