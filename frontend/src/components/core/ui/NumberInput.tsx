"use client"

import { forwardRef, useEffect, useRef } from "react"

export type NumberInputProps = {
  value?: number
  onChange?: (value: number) => void
  onBlur?: () => void
}

function parseNumber(text: string) {
  const n = Number(text)
  return Number.isNaN(n) ? 0 : n
}

const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(
  ({ value, onChange, onBlur }, ref) => {
    const innerRef = useRef<HTMLInputElement | null>(null)

    // sync when reset / api change
    useEffect(() => {
      if (innerRef.current && value !== undefined) {
        innerRef.current.value = String(value)
      }
    }, [value])

    return (
      <input
        ref={(node) => {
          innerRef.current = node
          if (typeof ref === "function") ref(node)
          else if (ref) (ref as any).current = node
        }}
        type="number"
        onBlur={(e) => {
          const parsed = parseNumber(e.target.value)
          onChange?.(parsed)
          onBlur?.()
        }}
      />
    )
  },
)

NumberInput.displayName = "NumberInput"
export default NumberInput
