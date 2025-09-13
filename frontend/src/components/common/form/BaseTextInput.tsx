import { useDebouncedCallback } from "@/hooks/useDebouncedCallback"
import React, { forwardRef, useEffect, useId, useState } from "react"
import { BASE_LABEL_CLASS, containerClass, inputClass } from "./inputStyles"
import { X } from "lucide-react"

export type BaseTextInputProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "onChange" | "value"
> & {
  value: string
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
}

export const BaseTextInput = forwardRef<HTMLInputElement, BaseTextInputProps>(
  (
    {
      value,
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
      ...rest
    },
    ref,
  ) => {
    const autoId = useId()
    const inputId = id ?? `in-${autoId}`
    const [inner, setInner] = useState(value)

    useEffect(() => {
      console.log(123)

      setInner(value)
    }, [value])

    const debounced = useDebouncedCallback((v: string) => {
      onDebouncedChange?.(v)
    }, debounceMs)

    const hasError = !!error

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
            ref={ref}
            disabled={disabled}
            value={inner}
            onChange={(e) => {
              const v = e.target.value
              setInner(v)
              onChange?.(v)
              debounced(v)
            }}
            className={inputClass({ hasError, hasSlots: !!(left || right), className })}
            aria-invalid={hasError || undefined}
            aria-describedby={hint ? `${inputId}-hint` : undefined}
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
  },
)
BaseTextInput.displayName = "BaseTextInput"
