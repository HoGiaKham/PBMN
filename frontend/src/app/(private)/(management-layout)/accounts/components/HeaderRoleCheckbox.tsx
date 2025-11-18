"use client"

import clsx from "clsx"

export interface HeaderRoleCheckboxProps {
  /** Checkbox có được enable hay không */
  enabled: boolean
  /** Checkbox có được chọn hay không */
  checked: boolean
  /** Có thay đổi chưa lưu hay không */
  hasChanges: boolean
  /** Callback khi checkbox thay đổi */
  onChange: () => void
}

/**
 * Component checkbox chung cho header của table
 * - Xanh lá đậm: đã chọn tất cả và không có thay đổi (checked && !hasChanges)
 * - Xám: chưa chọn hoặc có thay đổi chưa lưu
 * - Checkmark: chỉ hiển thị khi checked && !hasChanges
 * - Dot đỏ: báo hiệu có thay đổi chưa lưu
 */
export default function HeaderRoleCheckbox({
  enabled,
  checked,
  hasChanges,
  onChange,
}: HeaderRoleCheckboxProps) {
  return (
    <label
      className={clsx(
        "relative inline-flex items-center justify-center rounded-md transition-all duration-150",
        enabled
          ? "cursor-pointer hover:scale-105 active:scale-95"
          : "cursor-not-allowed opacity-60",
      )}
      onClick={(e) => e.stopPropagation()}
    >
      <input
        type="checkbox"
        className="sr-only"
        disabled={!enabled}
        checked={checked}
        onChange={() => {
          if (!enabled) return
          onChange()
        }}
      />
      <span
        className={clsx(
          "flex h-5 w-5 items-center justify-center rounded border transition-all duration-150",
          enabled
            ? checked
              ? hasChanges
                ? "border-blue-800 bg-blue-800 text-white"
                : "border-green-800 bg-green-800 text-white"
              : "border-slate-300 bg-white hover:border-primary"
            : "border-slate-200 bg-slate-100",
        )}
      >
        {enabled && checked && (
          <svg
            className="h-4 w-4 text-white"
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </span>
      {enabled && hasChanges && (
        <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-red-700 border-2 border-white shadow-sm" />
      )}
    </label>
  )
}

