"use client"

import clsx from "clsx"

export interface RoleCheckboxProps {
  /** Checkbox có được enable hay không */
  enabled: boolean
  /** Checkbox có được chọn hay không */
  selected: boolean
  /** Có thay đổi chưa lưu hay không */
  hasChanges: boolean
  /** Callback khi checkbox thay đổi */
  onChange?: (checked: boolean) => void
  /** Có hiển thị checkmark khi selected và có changes hay không (default: true) */
  showCheckmarkWhenHasChanges?: boolean
  /** Màu khi selected và có changes (default: "blue") */
  pendingColor?: "blue" | "green"
}

/**
 * Component checkbox chung để hiển thị trạng thái role/ownership
 * - Xanh lá đậm: đã áp dụng (selected && !hasChanges)
 * - Xanh dương: có thay đổi chưa lưu (selected && hasChanges)
 * - Xám: chưa chọn
 * - Dot đỏ: báo hiệu có thay đổi chưa lưu
 */
export default function RoleCheckbox({
  enabled,
  selected,
  hasChanges,
  onChange,
  showCheckmarkWhenHasChanges = true,
  pendingColor = "blue",
}: RoleCheckboxProps) {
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
        checked={enabled ? selected : false}
        onChange={(event) => {
          if (!enabled || !onChange) return
          onChange(event.target.checked)
        }}
      />
      <span
        className={clsx(
          "flex h-5 w-5 items-center justify-center rounded border transition-all duration-150",
          enabled
            ? selected
              ? hasChanges
                ? showCheckmarkWhenHasChanges
                  ? pendingColor === "blue"
                    ? "border-blue-800 bg-blue-800 text-white"
                    : "border-green-800 bg-green-800 text-white"
                  : "border-blue-800 bg-blue-800 text-white"
                : "border-green-800 bg-green-800 text-white"
              : "border-slate-300 bg-white hover:border-primary"
            : "border-slate-200 bg-slate-100",
        )}
      >
        {enabled && selected && (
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

