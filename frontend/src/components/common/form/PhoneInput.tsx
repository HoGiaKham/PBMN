"use client"

import { useState, useRef, useEffect } from "react"
import { LuChevronDown as ChevronDown } from "react-icons/lu"

interface PhoneInputProps {
  value: string
  onChange: (value: string) => void
  phoneNumbers?: string[]
  placeholder?: string
  disabled?: boolean
}

export default function PhoneInput({
  value,
  onChange,
  phoneNumbers = [],
  placeholder,
  disabled = false,
}: PhoneInputProps) {
  const [showDropdown, setShowDropdown] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  // Close dropdown khi click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowDropdown(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const hasPhoneNumbers = phoneNumbers && phoneNumbers.length > 0

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          type="tel"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="input-normal pr-10"
          disabled={disabled}
        />
        {hasPhoneNumbers && (
          <button
            type="button"
            onClick={() => setShowDropdown(!showDropdown)}
            disabled={disabled}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-100 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronDown className="w-4 h-4 text-slate-500" />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {showDropdown && hasPhoneNumbers && !disabled && (
        <div className="absolute z-10 mt-1 w-full bg-white border border-slate-300 rounded-sm shadow-lg max-h-40 overflow-y-auto">
          {phoneNumbers.map((phone, index) => (
            <button
              key={index}
              type="button"
              onClick={() => {
                onChange(phone)
                setShowDropdown(false)
              }}
              className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 transition-colors"
            >
              {phone}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

