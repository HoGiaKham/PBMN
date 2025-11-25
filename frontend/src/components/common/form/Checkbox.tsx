"use client"

import clsx from "clsx"

export interface CheckboxProps {
  /** Checkbox có được chọn hay không */
  checked: boolean
  /** Checkbox có được enable hay không (default: true) */
  enabled?: boolean
  /** Callback khi checkbox thay đổi */
  onChange?: (checked: boolean) => void
  /** Kích thước checkbox (default: "md") */
  size?: "sm" | "md" | "lg"
  /** Màu khi selected (default: "green") */
  color?: "green" | "blue"
  /** ClassName tùy chỉnh cho container */
  className?: string
}

/**
 * Component checkbox tinh gọn với style đẹp
 * - Xanh lá đậm: đã chọn (checked)
 * - Xám: chưa chọn
 * - Hover effects và transitions mượt mà
 */
export default function Checkbox({
  checked,
  enabled = true,
  onChange,
  size = "md",
  color = "green",
  className,
}: CheckboxProps) {
  const sizeClasses = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6",
  }

  const iconSizeClasses = {
    sm: "h-3 w-3",
    md: "h-4 w-4",
    lg: "h-5 w-5",
  }

  return (
    <label
      className={clsx(
        "relative inline-flex items-center justify-center rounded-md transition-all duration-150",
        enabled
          ? "cursor-pointer hover:scale-105 active:scale-95"
          : "cursor-not-allowed opacity-60",
        className,
      )}
      onClick={(e) => e.stopPropagation()}
    >
      <input
        type="checkbox"
        className="sr-only"
        disabled={!enabled}
        checked={checked}
        onChange={(event) => {
          if (!enabled || !onChange) return
          onChange(event.target.checked)
        }}
      />
      <span
        className={clsx(
          "flex items-center justify-center rounded border transition-all duration-150",
          sizeClasses[size],
          enabled
            ? checked
              ? color === "green"
                ? "border-green-800 bg-green-800 text-white"
                : "border-blue-800 bg-blue-800 text-white"
              : "border-slate-300 bg-white hover:border-primary"
            : "border-slate-200 bg-slate-100",
        )}
      >
        {enabled && checked && (
          <svg
            className={clsx("text-white", iconSizeClasses[size])}
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </span>
    </label>
  )
}

