"use client"

import flatpickr from "flatpickr"
import { X } from "lucide-react"
import { useEffect, useId, useRef, useState } from "react"
import { BASE_LABEL_CLASS, containerClass, inputClass } from "./inputStyles"

type TimePickerProps = {
  value?: Date | string | null
  defaultValue?: Date | string | null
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
  defaultValue,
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

  const [inner, setInner] = useState<string>(
    defaultValue instanceof Date
      ? flatpickr.formatDate(defaultValue, "H:i")
      : (defaultValue as string) || "",
  )

  const hasError = !!error

  useEffect(() => {
    if (value instanceof Date) {
      const formatted = flatpickr.formatDate(value, "H:i")
      setInner(formatted)
      fp.current?.setDate(value, false) // update UI
    } else if (typeof value === "string") {
      setInner(value)
      fp.current?.setDate(value, false)
    } else if (value === null || value === undefined) {
      setInner("")
      fp.current?.clear()
    }
  }, [value])

  useEffect(() => {
    if (inputRef.current) {
      fp.current = flatpickr(inputRef.current, {
        enableTime: true,
        noCalendar: true, // chỉ hiện time picker
        dateFormat: "H:i",
        time_24hr: true,
        defaultDate: defaultValue || undefined,
        allowInput: true,
        onChange: (selectedDates) => {
          const d = selectedDates[0] || null
          const formatted = d ? flatpickr.formatDate(d, "H:i") : ""
          setInner(formatted)
          console.log(1, formatted)

          onChange?.(formatted || null)
        },
        onClose: (selectedDates, dateStr) => {
          // xử lý khi user gõ tay rồi blur
          if (dateStr) {
            setInner(dateStr)
            onChange?.(dateStr)
          } else {
            setInner("")
            onChange?.(null)
          }
        },
      })
    }
    return () => {
      fp.current?.destroy()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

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
          value={inner}
          autoComplete="off"
          onChange={(e) => {
            setInner(e.target.value)
          }}
          className={inputClass({ hasError, hasSlots: !!(left || right), className })}
          aria-invalid={hasError || undefined}
          aria-describedby={hint ? `${inputId}-hint` : undefined}
          placeholder={placeholder}
        />

        {clearable && !!inner && !disabled && (
          <button
            type="button"
            onClick={() => {
              setInner("")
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
