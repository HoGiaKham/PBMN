import { useDebouncedCallback } from "@/hooks/useDebouncedCallback"
import React, { forwardRef, useEffect, useId, useRef, useState } from "react"
import { BASE_LABEL_CLASS, containerClass, inputClass } from "./inputStyles"
import { X } from "lucide-react"

export type BaseTextareaProps = Omit<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>,
  "onChange" | "value"
> & {
  value?: string
  onChange?: (value: string) => void
  onDebouncedChange?: (value: string) => void
  debounceMs?: number
  label?: React.ReactNode
  hint?: React.ReactNode
  error?: React.ReactNode
  clearable?: boolean
  containerClassName?: string
  maxHeight?: number | string
}

export const BaseTextarea = forwardRef<HTMLTextAreaElement, BaseTextareaProps>(
  (
    {
      value,
      onChange,
      onDebouncedChange,
      debounceMs = 300,
      label,
      hint,
      error,
      clearable,
      className,
      containerClassName,
      id,
      disabled,
      maxHeight,
      rows = 1,
      ...rest
    },
    ref,
  ) => {
    const autoId = useId()
    const textareaId = id ?? `ta-${autoId}`
    const [inner, setInner] = useState(value)
    const textareaRef = useRef<HTMLTextAreaElement | null>(null)

    useEffect(() => setInner(value), [value])

    const debounced = useDebouncedCallback((v: string) => {
      onDebouncedChange?.(v)
    }, debounceMs)

    const hasError = !!error

    // Auto resize height
    useEffect(() => {
      const el = textareaRef.current
      if (!el) return

      // luôn reset về auto để tính đúng scrollHeight
      el.style.height = "auto"

      const lineHeight = parseInt(window.getComputedStyle(el).lineHeight || "20", 10)
      const minHeight = Math.max(lineHeight * (rows ?? 1), 38)

      const newHeight = Math.max(el.scrollHeight, minHeight)
      el.style.height = newHeight + "px"
    }, [inner, rows])

    // Tính minHeight dựa theo rows
    const lineHeight = 20 // giả định line-height ~20px
    const minHeight = rows * lineHeight < 38 ? 38 : rows * lineHeight

    return (
      <div className={containerClass(containerClassName)}>
        {label && (
          <label htmlFor={textareaId} className={BASE_LABEL_CLASS}>
            {label}
          </label>
        )}
        <div className="relative flex">
          <textarea
            id={textareaId}
            ref={(node) => {
              textareaRef.current = node
              if (typeof ref === "function") ref(node)
              else if (ref) (ref as React.RefObject<HTMLTextAreaElement | null>).current = node
            }}
            disabled={disabled}
            value={inner}
            rows={rows}
            onChange={(e) => {
              const v = e.target.value
              setInner(v)
              onChange?.(v)
              debounced(v)
            }}
            className={
              inputClass({ hasError, className }) + " resize-none overflow-auto custom-scrollbar"
            }
            aria-invalid={hasError || undefined}
            aria-describedby={hint ? `${textareaId}-hint` : undefined}
            style={{
              minHeight: `${minHeight}px`,
              maxHeight: maxHeight
                ? typeof maxHeight === "number"
                  ? `${maxHeight}px`
                  : maxHeight
                : undefined,
            }}
            {...rest}
          />

          {clearable && !!inner && !disabled && (
            <button
              type="button"
              onClick={() => {
                setInner("")
                onChange?.("")
                debounced("")
              }}
              className="absolute right-2 top-2 text-zinc-500 hover:text-zinc-700"
              aria-label="Xóa"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {hint && !hasError && (
          <div id={`${textareaId}-hint`} className="mt-1 mx-1 text-xs text-zinc-500">
            {hint}
          </div>
        )}
        {hasError && <div className="text-xs text-red-600">{error}</div>}
      </div>
    )
  },
)

BaseTextarea.displayName = "BaseTextarea"
