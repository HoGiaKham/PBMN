"use client"

import flatpickr from "flatpickr"
import { LuX as X } from "react-icons/lu"
import { useEffect, useId, useRef } from "react"
import { BASE_LABEL_CLASS, containerClass, inputClass } from "./inputStyles"

type TimePickerProps = {
  value?: Date | string | null
  onChange?: (time: string | null) => void
  label?: React.ReactNode
  hint?: React.ReactNode
  error?: React.ReactNode
  left?: React.ReactNode
  right?: React.ReactNode
  clearable?: boolean
  className?: string
  containerClassName?: string
  placeholder?: string
  disabled?: boolean
}

export default function TimePicker({
  value,
  onChange,
  label,
  hint,
  error,
  left,
  right,
  clearable,
  className,
  containerClassName,
  placeholder = "Chọn giờ",
  disabled,
}: TimePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const fp = useRef<flatpickr.Instance | null>(null)
  const autoId = useId()
  const inputId = `tp-${autoId}`

  const hasError = !!error

  // giữ callback mới nhất
  const onChangeRef = useRef(onChange)
  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  // khởi tạo flatpickr
  useEffect(() => {
    if (!inputRef.current) return

    fp.current = flatpickr(inputRef.current, {
      enableTime: true,
      noCalendar: true,
      dateFormat: "H:i",
      time_24hr: true,
      allowInput: true,
      onChange: (selectedDates: Date[]) => {
        const d = selectedDates[0] || null
        const formatted = d ? flatpickr.formatDate(d, "H:i") : ""
        onChangeRef.current?.(formatted || null)
      },
      onClose: (_, dateStr: string) => {
        onChangeRef.current?.(dateStr || null)
      },
    })

    return () => {
      fp.current?.destroy()
    }
  }, [])

  // sync value từ props -> flatpickr UI
  useEffect(() => {
    if (!fp.current) return

    if (value instanceof Date) {
      fp.current.setDate(value, false)
    } else if (typeof value === "string") {
      fp.current.setDate(value, false)
    } else {
      fp.current.clear()
    }
  }, [value])

  return (
    <div className={containerClass(containerClassName)}>
      {label && (
        <label htmlFor={inputId} className={BASE_LABEL_CLASS}>
          {label}
        </label>
      )}

      <div className="relative">
        {left && <div className="absolute left-2 top-1/2 -translate-y-1/2">{left}</div>}

        <input
          id={inputId}
          ref={inputRef}
          disabled={disabled}
          value={value instanceof Date ? flatpickr.formatDate(value, "H:i") : value || ""}
          autoComplete="off"
          onChange={(e) => onChange?.(e.target.value || null)}
          className={inputClass({
            hasError,
            hasLeft: !!left,
            hasRight: !!right,
            className,
          })}
          aria-invalid={hasError || undefined}
          aria-describedby={hint ? `${inputId}-hint` : undefined}
          placeholder={placeholder}
        />

        {clearable && !!value && !disabled && (
          <button
            type="button"
            onClick={() => {
              fp.current?.clear()
              onChange?.(null)
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-700"
            aria-label="Xóa"
          >
            <X size={16} />
          </button>
        )}

        {!clearable && right && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2">{right}</div>
        )}
      </div>

      {hint && !hasError && (
        <div id={`${inputId}-hint`} className="mt-1 mx-1 text-xs text-zinc-500">
          {hint}
        </div>
      )}
      {hasError && <div className="text-xs text-red-600">{error}</div>}
    </div>
  )
}
