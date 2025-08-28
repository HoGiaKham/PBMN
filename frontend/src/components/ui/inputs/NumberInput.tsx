import { useDebouncedCallback } from "@/hooks/useDebouncedCallback"
import { formatViCurrency, formatViDecimal, parseViNumber } from "@/lib/server"
import React, { forwardRef, useEffect, useId, useState } from "react"
import { BASE_LABEL_CLASS, containerClass, inputClass } from "./inputStyles"

type CommonNumberProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "value" | "onChange" | "type"
> & {
  value: number | null
  onChange?: (value: number | null) => void
  onDebouncedChange?: (value: number | null) => void
  debounceMs?: number
  label?: React.ReactNode
  hint?: React.ReactNode
  error?: React.ReactNode
  formatOnBlur?: boolean
  left?: React.ReactNode
  right?: React.ReactNode
  containerClassName?: string
}

function useSyncRaw(value: number | null, toDisplay: (n: number) => string) {
  const [raw, setRaw] = useState<string>(value == null ? "" : toDisplay(value))
  useEffect(() => {
    setRaw(value == null ? "" : toDisplay(value))
  }, [value, toDisplay])
  return [raw, setRaw] as const
}

/* -------- Quantity (integer) -------- */
export const QuantityInputVi = forwardRef<HTMLInputElement, CommonNumberProps>(
  (
    {
      value,
      onChange,
      onDebouncedChange,
      debounceMs = 300,
      label,
      hint,
      error,
      formatOnBlur = true,
      id,
      disabled,
      className,
      left,
      right,
      containerClassName,
      ...rest
    },
    ref,
  ) => {
    const autoId = useId()
    const inputId = id ?? `qty-${autoId}`
    const [focused, setFocused] = useState(false)
    const [raw, setRaw] = useSyncRaw(value, (n) => formatViDecimal(Math.trunc(n), 0, true))
    const debounced = useDebouncedCallback((v: number | null) => onDebouncedChange?.(v), debounceMs)
    const showValue = focused
      ? raw
      : value == null
        ? ""
        : formatViDecimal(Math.trunc(value), 0, true)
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
            ref={ref}
            id={inputId}
            value={showValue}
            disabled={disabled}
            inputMode="numeric"
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false)
              if (formatOnBlur && value != null) setRaw(formatViDecimal(Math.trunc(value), 0, true))
            }}
            onChange={(e) => {
              const v = e.target.value
              setRaw(v)
              const num = parseViNumber(v)
              const intVal = num == null ? null : Math.trunc(num)
              onChange?.(intVal)
              debounced(intVal)
            }}
            className={inputClass({ hasError, hasSlots: !!(left || right), className })}
            aria-invalid={hasError || undefined}
            {...rest}
          />
          {right && <div className="absolute right-2 top-1/2 -translate-y-1/2">{right}</div>}
        </div>
        {hint && !hasError && <div className="text-xs text-zinc-500">{hint}</div>}
        {hasError && <div className="text-xs text-red-600">{error}</div>}
      </div>
    )
  },
)
QuantityInputVi.displayName = "QuantityInputVi"

/* -------- Float (decimal) -------- */
export const FloatInputVi = forwardRef<
  HTMLInputElement,
  CommonNumberProps & { fractionDigits?: number }
>(
  (
    {
      value,
      onChange,
      onDebouncedChange,
      debounceMs = 300,
      fractionDigits = 2,
      label,
      hint,
      error,
      formatOnBlur = true,
      id,
      disabled,
      className,
      left,
      right,
      containerClassName,
      ...rest
    },
    ref,
  ) => {
    const autoId = useId()
    const inputId = id ?? `flt-${autoId}`
    const [focused, setFocused] = useState(false)
    const [raw, setRaw] = useSyncRaw(value, (n) => formatViDecimal(n, fractionDigits, true))
    const debounced = useDebouncedCallback((v: number | null) => onDebouncedChange?.(v), debounceMs)
    const showValue = focused
      ? raw
      : value == null
        ? ""
        : formatViDecimal(value, fractionDigits, true)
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
            ref={ref}
            id={inputId}
            value={showValue}
            disabled={disabled}
            inputMode="decimal"
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false)
              if (formatOnBlur && value != null)
                setRaw(formatViDecimal(value, fractionDigits, true))
            }}
            onChange={(e) => {
              const v = e.target.value
              setRaw(v)
              const num = parseViNumber(v)
              const rounded = num == null ? null : Number(num.toFixed(Math.max(0, fractionDigits)))
              onChange?.(rounded)
              debounced(rounded)
            }}
            className={inputClass({ hasError, hasSlots: !!(left || right), className })}
            aria-invalid={hasError || undefined}
            {...rest}
          />
          {right && <div className="absolute right-2 top-1/2 -translate-y-1/2">{right}</div>}
        </div>
        {hint && !hasError && <div className="text-xs text-zinc-500">{hint}</div>}
        {hasError && <div className="text-xs text-red-600">{error}</div>}
      </div>
    )
  },
)
FloatInputVi.displayName = "FloatInputVi"

/* -------- Currency (vi-VN) -------- */
export const CurrencyInputVi = forwardRef<
  HTMLInputElement,
  CommonNumberProps & { currency?: string; fractionDigits?: number }
>(
  (
    {
      value,
      onChange,
      onDebouncedChange,
      debounceMs = 300,
      currency = "VND",
      fractionDigits = 0,
      label,
      hint,
      error,
      formatOnBlur = true,
      id,
      disabled,
      className,
      left,
      right,
      containerClassName,
      ...rest
    },
    ref,
  ) => {
    const autoId = useId()
    const inputId = id ?? `cur-${autoId}`
    const [focused, setFocused] = useState(false)
    const [raw, setRaw] = useSyncRaw(value, (n) => formatViCurrency(n, currency, fractionDigits))
    const debounced = useDebouncedCallback((v: number | null) => onDebouncedChange?.(v), debounceMs)
    const showValue = focused
      ? raw
      : value == null
        ? ""
        : formatViCurrency(value, currency, fractionDigits)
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
            ref={ref}
            id={inputId}
            value={showValue}
            disabled={disabled}
            inputMode="decimal"
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false)
              if (formatOnBlur && value != null)
                setRaw(formatViCurrency(value, currency, fractionDigits))
            }}
            onChange={(e) => {
              const v = e.target.value
              setRaw(v)
              const num = parseViNumber(v)
              const normalized =
                num == null ? null : Number(num.toFixed(Math.max(0, fractionDigits)))
              onChange?.(normalized)
              debounced(normalized)
            }}
            className={inputClass({ hasError, hasSlots: !!(left || right), className })}
            aria-invalid={hasError || undefined}
            {...rest}
          />
          {right && <div className="absolute right-2 top-1/2 -translate-y-1/2">{right}</div>}
        </div>
        {hint && !hasError && <div className="text-xs text-zinc-500">{hint}</div>}
        {hasError && <div className="text-xs text-red-600">{error}</div>}
      </div>
    )
  },
)
CurrencyInputVi.displayName = "CurrencyInputVi"
