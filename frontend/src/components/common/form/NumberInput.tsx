import { useDebouncedCallback } from "@/hooks/useDebouncedCallback"
import { formatViCurrency, formatViDecimal, parseViNumber } from "@/lib/server"
import React, { forwardRef, useEffect, useId, useRef, useState, useImperativeHandle } from "react"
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
  left?: React.ReactNode
  right?: React.ReactNode
  containerClassName?: string
}

/* ---------- caret helpers (giữ vị trí con trỏ sau khi chèn dấu . , và ký hiệu tiền tệ) ---------- */
function countDigitsBefore(str: string, pos: number) {
  const slice = str.slice(0, Math.max(0, pos))
  const m = slice.match(/\d/g)
  return m ? m.length : 0
}

function caretIndexFromDigits(newStr: string, digitsBefore: number) {
  if (digitsBefore <= 0) {
    const first = newStr.search(/\d/)
    return first >= 0 ? first : newStr.length
  }
  let seen = 0
  for (let i = 0; i < newStr.length; i++) {
    if (/\d/.test(newStr[i])) {
      seen++
      if (seen === digitsBefore) {
        // đặt sau chữ số thứ N
        return i + 1
      }
    }
  }
  // nếu ít chữ số hơn kỳ vọng, đặt sau chữ số cuối (trước suffix, nếu có)
  for (let i = newStr.length - 1; i >= 0; i--) {
    if (/\d/.test(newStr[i])) return i + 1
  }
  return newStr.length
}

/* ---------- hook format realtime chung ---------- */
function useRealtimeFormattedInput({
  value,
  toFormat,
  toNormalize,
  onChange,
  onDebouncedChange,
  debounceMs,
}: {
  value: number | null
  toFormat: (n: number) => string
  toNormalize: (num: number | null) => number | null
  onChange?: (v: number | null) => void
  onDebouncedChange?: (v: number | null) => void
  debounceMs: number
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState<string>(value == null ? "" : toFormat(value))
  const debounced = useDebouncedCallback((v: number | null) => onDebouncedChange?.(v), debounceMs)

  // đồng bộ khi value từ cha thay đổi (ví dụ reset form)
  useEffect(() => {
    const next = value == null ? "" : toFormat(value)
    setText(next)
  }, [value, toFormat])

  function applyTextAndCaret(nextText: string, nextCaretDigitsFromStart: number) {
    setText(nextText)
    // đặt caret ở frame tiếp theo để chắc chắn sau khi React đã render
    requestAnimationFrame(() => {
      const el = inputRef.current
      if (!el) return
      const caret = caretIndexFromDigits(nextText, nextCaretDigitsFromStart)
      el.setSelectionRange(caret, caret)
    })
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value
    const caretPos = e.target.selectionStart ?? raw.length
    const digitsBefore = countDigitsBefore(raw, caretPos)

    // cho phép rỗng hoàn toàn
    if (raw === "") {
      applyTextAndCaret("", 0)
      onChange?.(null)
      debounced(null)
      return
    }

    // parse và format
    const num = parseViNumber(raw)
    // Nếu người dùng đang gõ ký tự không thể parse (vd chỉ có "-"), cho phép xoá tiếp
    if (num == null) {
      // giữ nguyên text người dùng nhưng không gọi onChange
      setText(raw)
      // caret đã có sẵn từ browser (do chưa đổi text), khỏi set lại để tránh nhảy
      return
    }

    const normalized = toNormalize(num)
    const formatted = normalized == null ? "" : toFormat(normalized)

    applyTextAndCaret(formatted, digitsBefore)
    onChange?.(normalized)
    debounced(normalized)
  }

  return { inputRef, text, setText, handleChange }
}

/* =========================================
   Quantity (integer)
========================================= */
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
    const hasError = !!error

    const toFormat = (n: number) => formatViDecimal(Math.trunc(n), 0, true)
    const toNormalize = (n: number | null) => (n == null ? null : Math.trunc(n))

    const { inputRef, text, handleChange } = useRealtimeFormattedInput({
      value,
      toFormat,
      toNormalize,
      onChange,
      onDebouncedChange,
      debounceMs,
    })

    useImperativeHandle(ref, () => inputRef.current as HTMLInputElement)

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
            ref={inputRef}
            id={inputId}
            value={text}
            disabled={disabled}
            inputMode="numeric"
            onChange={handleChange}
            className={inputClass({
              hasError,
              hasLeft: !!left,
              hasRight: !!right,
              className,
            })}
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

/* =========================================
   Float (decimal)
========================================= */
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
    const hasError = !!error

    const toFormat = (n: number) => formatViDecimal(n, fractionDigits, true)
    const toNormalize = (n: number | null) =>
      n == null ? null : Number(n.toFixed(Math.max(0, fractionDigits)))

    const { inputRef, text, handleChange } = useRealtimeFormattedInput({
      value,
      toFormat,
      toNormalize,
      onChange,
      onDebouncedChange,
      debounceMs,
    })

    useImperativeHandle(ref, () => inputRef.current as HTMLInputElement)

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
            ref={inputRef}
            id={inputId}
            value={text}
            disabled={disabled}
            inputMode="decimal"
            onChange={handleChange}
            className={inputClass({
              hasError,
              hasLeft: !!left,
              hasRight: !!right,
              className,
            })}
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

/* =========================================
   Currency (vi-VN)
========================================= */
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
    const hasError = !!error

    const toFormat = (n: number) => formatViCurrency(n, currency, fractionDigits)
    const toNormalize = (n: number | null) =>
      n == null ? null : Number(n.toFixed(Math.max(0, fractionDigits)))

    const { inputRef, text, handleChange, setText } = useRealtimeFormattedInput({
      value,
      toFormat,
      toNormalize,
      onChange,
      onDebouncedChange,
      debounceMs,
    })

    useImperativeHandle(ref, () => inputRef.current as HTMLInputElement)

    function handleCurrencyChange(e: React.ChangeEvent<HTMLInputElement>) {
      const raw = e.target.value.trim()
      if (raw === "₫" || raw === "" || raw === "0 ₫") {
        // người dùng xoá hết → set về "0"
        setText("") // hiển thị trống
        onChange?.(null) // 👈 trả về null
        onDebouncedChange?.(null)
        return
      }
      handleChange(e)
    }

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
            ref={inputRef}
            id={inputId}
            value={text}
            disabled={disabled}
            inputMode="decimal"
            onChange={handleCurrencyChange}
            className={inputClass({
              hasError,
              hasLeft: !!left,
              hasRight: !!right,
              className,
            })}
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
