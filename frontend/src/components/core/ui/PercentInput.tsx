"use client"

import { forwardRef, useEffect, useRef } from "react"

export type PercentInputProps = {
  value?: number
  onChange?: (value: number) => void
  onBlur?: () => void
}

function formatPercent(value?: number) {
  if (value == null) return ""
  return `${value}%`
}

function parsePercent(text: string) {
  return Number(text.replace("%", ""))
}

const PercentInput = forwardRef<HTMLInputElement, PercentInputProps>(
  ({ value, onChange, onBlur }, ref) => {
    const innerRef = useRef<HTMLInputElement | null>(null)

    // sync when reset / api change
    useEffect(() => {
      if (innerRef.current) {
        innerRef.current.value = formatPercent(value)
      }
    }, [value])

    return (
      <input
        ref={(node) => {
          innerRef.current = node
          if (typeof ref === "function") ref(node)
          else if (ref) (ref as any).current = node
        }}
        inputMode="numeric"
        onBlur={(e) => {
          const parsed = parsePercent(e.target.value)
          onChange?.(parsed)
          e.target.value = formatPercent(parsed)
          onBlur?.()
        }}
      />
    )
  },
)

PercentInput.displayName = "PercentInput"
export default PercentInput
