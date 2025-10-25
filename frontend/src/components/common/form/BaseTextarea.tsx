import { useDebouncedCallback } from "@/hooks/useDebouncedCallback"
import React, { forwardRef, useId, useRef, useEffect } from "react"
import { BASE_LABEL_CLASS, containerClass, inputClass } from "./inputStyles"
import { LuX as X } from "react-icons/lu"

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
  left?: React.ReactNode
  right?: React.ReactNode
  clearable?: boolean
  containerClassName?: string
  maxHeight?: number | string
}

export const BaseTextarea = forwardRef<HTMLTextAreaElement, BaseTextareaProps>(
  (
    {
      value = "",
      onChange,
      onDebouncedChange,
      debounceMs = 300,
      label,
      hint,
      error,
      left,
      right,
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
    const textareaRef = useRef<HTMLTextAreaElement | null>(null)

    const debounced = useDebouncedCallback((v: string) => {
      onDebouncedChange?.(v)
    }, debounceMs)

    const hasError = !!error

    // Auto resize height
    useEffect(() => {
      const el = textareaRef.current
      if (!el) return

      el.style.height = "auto"
      const lineHeight = parseInt(window.getComputedStyle(el).lineHeight || "20", 10)
      const minHeight = Math.max(lineHeight * (rows ?? 1), 38)
      const newHeight = Math.max(el.scrollHeight, minHeight)
      el.style.height = newHeight + "px"
    }, [value, rows])

    // Tính minHeight dựa theo rows
    const lineHeight = 20
    const minHeight = rows * lineHeight < 38 ? 38 : rows * lineHeight

    return (
      <div className={containerClass(containerClassName)}>
        {label && (
          <label htmlFor={textareaId} className={BASE_LABEL_CLASS}>
            {label}
          </label>
        )}

        <div className="relative flex">
          {left && <div className="absolute left-2 top-2 flex items-start">{left}</div>}

          <textarea
            id={textareaId}
            ref={(node) => {
              textareaRef.current = node
              if (typeof ref === "function") ref(node)
              else if (ref) (ref as React.RefObject<HTMLTextAreaElement | null>).current = node
            }}
            disabled={disabled}
            value={value}
            rows={rows}
            onChange={(e) => {
              const v = e.target.value
              onChange?.(v)
              debounced(v)
            }}
            className={
              inputClass({
                hasError,
                hasLeft: !!left,
                hasRight: !!right || clearable,
                className,
              }) + " resize-none overflow-auto custom-scrollbar"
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

          {clearable && !!value && !disabled && (
            <button
              type="button"
              onClick={() => {
                onChange?.("")
                debounced("")
              }}
              className="absolute right-2 top-0 text-zinc-500 hover:text-zinc-700 h-[38px] flex items-center justify-center"
              aria-label="Xóa"
            >
              <X size={16} />
            </button>
          )}

          {!clearable && right && (
            <div className="absolute right-3 top-0 flex items-center justify-center h-[38px]">
              {right}
            </div>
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
