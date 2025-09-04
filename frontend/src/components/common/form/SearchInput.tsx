"use client"

import { Search, Loader } from "lucide-react"
import { useState, useEffect, ChangeEvent, KeyboardEvent, FocusEvent } from "react"

interface SearchInputProps {
  className?: string
  placeholder?: string
  onChange?: (value: string) => void
  onSubmit?: (value: string) => void
  onBlur?: (e: FocusEvent<HTMLInputElement>) => void
  onFocus?: (e: FocusEvent<HTMLInputElement>) => void
  debounceDelay?: number // optional: mặc định 300ms
}

export default function SearchInput({
  className = "",
  placeholder = "Search for anything...",
  onChange,
  onSubmit,
  onBlur,
  onFocus,
  debounceDelay = 300,
}: SearchInputProps) {
  const [value, setValue] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Debounce onChange
  useEffect(() => {
    const handler = setTimeout(() => {
      onChange?.(value)
    }, debounceDelay)

    return () => {
      clearTimeout(handler)
    }
  }, [value, onChange, debounceDelay])

  const triggerSubmit = () => {
    if (isSubmitting) return

    setIsSubmitting(true)
    onSubmit?.(value)

    // Lock for 1 second
    setTimeout(() => {
      setIsSubmitting(false)
    }, 1000)
  }

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setValue(e.target.value)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault()
      triggerSubmit()
    }
  }

  return (
    <div
      className={`relative flex items-center border border-line rounded-df pr-10 pl-2 py-2 h-[38px] max-h-[38px] bg-white transition-all duration-300 ${isSubmitting ? "opacity-70 cursor-wait ring-1 ring-primary/30" : ""} ${className}`}
    >
      <Search className="w-5 h-5 mr-2 cursor-pointer text-slate-500" onClick={triggerSubmit} />
      <input
        type="text"
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onFocus={onFocus}
        onBlur={onBlur}
        placeholder={placeholder}
        disabled={isSubmitting}
        className={`flex-1 border-none outline-none text-slate-900 placeholder-slate-600 text-sm font-medium bg-transparent leading-normal ${isSubmitting ? "bg-slate-100 text-slate-500 cursor-wait" : ""}`}
      />

      {isSubmitting && (
        <Loader size={16} className="absolute right-3 text-slate-400 animate-spin" />
      )}
    </div>
  )
}
