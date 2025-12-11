"use client"

import { useState, useEffect, useCallback, type ChangeEvent } from "react"

interface CurrencyInputProps {
  value: number | string // Có thể nhận cả number hoặc string decimal từ backend
  onChange: (value: number) => void
  placeholder?: string
  min?: number
  disabled?: boolean
  className?: string
}

/**
 * Currency Input với format VND (dấu chấm phân cách hàng nghìn)
 * Luôn trả về number cho onChange, chỉ format hiển thị
 */
export default function CurrencyInput({
  value,
  onChange,
  placeholder,
  min = 0,
  disabled = false,
  className = "input-normal",
}: CurrencyInputProps) {
  const [displayValue, setDisplayValue] = useState("")
  const [isFocused, setIsFocused] = useState(false)

  // Normalize value từ prop (có thể là number hoặc string decimal)
  // Sử dụng useCallback để tránh warning dependency
  const normalizeValue = useCallback(
    (val: number | string): number => {
      if (typeof val === "string") {
        // Parse decimal string như "420000.00" thành number
        const parsed = parseFloat(val.replace(/[^\d.-]/g, ""))
        return isNaN(parsed) ? 0 : Math.max(Math.floor(parsed), min)
      }
      return isNaN(val) ? 0 : Math.max(Math.floor(val), min)
    },
    [min],
  )

  // Format number sang VND format với dấu chấm phân cách hàng nghìn
  const formatVND = (num: number): string => {
    if (num === 0 || isNaN(num)) return ""
    // Format với dấu chấm phân cách hàng nghìn (1.000.000)
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")
  }

  // Parse string về number (loại bỏ tất cả ký tự không phải số)
  const parseToNumber = (str: string): number => {
    if (!str) return 0
    const cleaned = str.replace(/[^\d]/g, "")
    const numValue = parseInt(cleaned, 10) || 0
    return Math.max(numValue, min) // Đảm bảo >= min
  }

  // Update display value khi value prop thay đổi (từ bên ngoài)
  useEffect(() => {
    if (!isFocused) {
      // Normalize value (có thể là string decimal từ backend)
      const normalizedValue = normalizeValue(value)
      // Chỉ update khi không focus để tránh conflict khi user đang nhập
      setDisplayValue(formatVND(normalizedValue))
    }
  }, [value, isFocused, normalizeValue])

  const handleFocus = () => {
    setIsFocused(true)
    // Khi focus, hiển thị số không format để dễ edit
    const normalizedValue = normalizeValue(value)
    setDisplayValue(normalizedValue === 0 ? "" : normalizedValue.toString())
  }

  const handleBlur = () => {
    setIsFocused(false)
    // Khi blur, parse về number và format lại
    const numValue = parseToNumber(displayValue)
    // Luôn đảm bảo onChange nhận number
    onChange(numValue)
    setDisplayValue(formatVND(numValue))
  }

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value

    // Loại bỏ tất cả ký tự không phải số
    const cleaned = inputValue.replace(/[^\d]/g, "")

    // Parse về number
    const numValue = parseToNumber(cleaned)

    // Format lại với dấu chấm phân cách hàng nghìn để hiển thị
    const formatted = formatVND(numValue)
    setDisplayValue(formatted)

    // Luôn đảm bảo onChange nhận number, không phải string
    onChange(numValue)
  }

  return (
    <input
      type="text"
      value={displayValue}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      placeholder={placeholder}
      disabled={disabled}
      className={className}
      inputMode="numeric"
    />
  )
}
