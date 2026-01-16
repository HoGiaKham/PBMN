"use client"

import { forwardRef, useEffect, useRef } from "react"
import { LOCALE } from "@/lib/constants"

/**
 * Base props cho formatted input
 * - Nhận toàn bộ props input thường
 * - Nhưng KHÔNG cho override value / onChange / onBlur
 */
export type CurrencyInputProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "value" | "onChange" | "onBlur"
> & {
  value?: number
  onChange?: (value: number) => void
  onBlur?: () => void
}

import { LOCALE } from "@/lib/constants"

function formatCurrency(value?: number) {
  if (value == null) return ""
  return new Intl.NumberFormat(LOCALE).format(value)
}

function parseCurrency(text: string) {
  return Number(text.replace(/[^\d]/g, ""))
}

const CurrencyInput = forwardRef<HTMLInputElement, CurrencyInputProps>(
  ({ value, onChange, onBlur, ...rest }, ref) => {
    const innerRef = useRef<HTMLInputElement | null>(null)

    // Sync DOM khi reset / api change
    useEffect(() => {
      if (innerRef.current) {
        innerRef.current.value = formatCurrency(value)
      }
    }, [value])

    return (
      <input
        {...rest} // 🔥 PASS TOÀN BỘ PROPS INPUT THUẦN
        ref={(node) => {
          innerRef.current = node
          if (typeof ref === "function") ref(node)
          else if (ref) (ref as React.MutableRefObject<HTMLInputElement | null>).current = node
        }}
        inputMode="numeric"
        onBlur={(e) => {
          const parsed = parseCurrency(e.target.value)
          onChange?.(parsed)
          e.target.value = formatCurrency(parsed)
          onBlur?.()
        }}
      />
    )
  },
)

CurrencyInput.displayName = "CurrencyInput"
export default CurrencyInput
