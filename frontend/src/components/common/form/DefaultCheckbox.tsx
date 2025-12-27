"use client"

import clsx from "clsx"

interface CheckboxProps {
  checked: boolean
  onChange?: (checked: boolean) => void
  disabled?: boolean
  className?: string
  title?: string
}

/**
 * Checkbox component đơn giản với style UI/UX đẹp
 * Thay thế cho input checkbox thông thường
 */
export default function DefaultCheckbox({
  checked,
  onChange,
  disabled = false,
  className,
  title,
}: CheckboxProps) {
  return (
    <label
      className={clsx(
        "relative inline-flex items-center justify-center rounded-md transition-all duration-150",
        disabled
          ? "cursor-not-allowed opacity-60"
          : "cursor-pointer hover:scale-105 active:scale-95",
        className,
      )}
      onClick={(e) => e.stopPropagation()}
      title={title}
    >
      <input
        type="checkbox"
        className="sr-only"
        disabled={disabled}
        checked={checked}
        onChange={(event) => {
          if (!disabled && onChange) {
            onChange(event.target.checked)
          }
        }}
      />
      <span
        className={clsx(
          "flex h-5 w-5 items-center justify-center rounded border transition-all duration-150",
          disabled
            ? checked
              ? "border-slate-300 bg-slate-400 text-white"
              : "border-slate-200 bg-slate-100"
            : checked
              ? "border-primary bg-primary text-white"
              : "border-slate-300 bg-white hover:border-primary",
        )}
      >
        {checked && (
          <svg
            className={clsx(
              "h-4 w-4",
              disabled ? "text-white" : "text-white",
            )}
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
