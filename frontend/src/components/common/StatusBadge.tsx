"use client"

import React from "react"
import clsx from "clsx"

type Variant = "active" | "inactive" | "failed" | "pending"

interface StatusBadgeProps {
  variant: Variant
  label?: string
  className?: string
}

const variantStyles: Record<Variant, { classes: string; label: string }> = {
  active: {
    classes: "bg-green-50 text-green-700 ring-1 ring-green-200",
    label: "Hoạt động",
  },
  inactive: {
    classes: "bg-slate-50 text-slate-700 ring-1 ring-slate-200",
    label: "Không hoạt động",
  },
  failed: {
    classes: "bg-red-50 text-red-700 ring-1 ring-red-200",
    label: "Lỗi",
  },
  pending: {
    classes: "bg-yellow-50 text-yellow-700 ring-1 ring-yellow-200",
    label: "Đang xử lý",
  },
}

export default function StatusBadge({ variant, label, className }: StatusBadgeProps) {
  return (
    <span
      className={clsx(
        "badge",
        variantStyles[variant].classes,
        className,
      )}
    >
      {label || variantStyles[variant].label}
    </span>
  )
}
