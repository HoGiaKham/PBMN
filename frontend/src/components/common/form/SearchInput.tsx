"use client"

import clsx from "clsx"
import { Search, Loader } from "lucide-react"
import {
  useState,
  ChangeEvent,
  KeyboardEvent,
  FocusEvent,
} from "react"
import { useDebouncedCallback } from "use-debounce"
import { BASE_INPUT_CLASS } from "./inputStyles"

interface SearchInputProps {
  className?: string
  placeholder?: string
  defaultValue?: string
  onChange?: (value: string) => void
  onSubmit?: (value: string) => void | Promise<void>
  onBlur?: (e: FocusEvent<HTMLInputElement>) => void
  onFocus?: (e: FocusEvent<HTMLInputElement>) => void
  debounceDelay?: number // mặc định 300ms
}

export default function SearchInput({
  className = "",
  placeholder = "Search for anything...",
  defaultValue = "",
  onChange,
  onSubmit,
  onBlur,
  onFocus,
  debounceDelay = 300,
}: SearchInputProps) {
  const [value, setValue] = useState(defaultValue)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Debounced onChange → gọi callback sau khi user ngừng gõ
  const debouncedOnChange = useDebouncedCallback((val: string) => {
    onChange?.(val)
  }, debounceDelay)

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    setValue(newValue)
    debouncedOnChange(newValue)
  }

  const triggerSubmit = async () => {
    if (isSubmitting) return
    setIsSubmitting(true)
    try {
      await onSubmit?.(value)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault()
      triggerSubmit()
    }
  }

  return (
    <div
      className={clsx(
        "relative flex items-center border border-line rounded-df pr-10 pl-2 py-2 h-[38px] max-h-[38px] bg-white transition-all duration-300",
        isSubmitting && "opacity-70 cursor-wait ring-1 ring-primary/30",
        className,
      )}
    >
      <Search
        className="w-5 h-5 mr-2 cursor-pointer text-slate-500"
        onClick={triggerSubmit}
      />
      <input
        type="text"
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onFocus={onFocus}
        onBlur={onBlur}
        placeholder={placeholder}
        disabled={isSubmitting}
        className={clsx(
          BASE_INPUT_CLASS,
          "flex-1 border-none outline-none !px-0 bg-transparent font-medium placeholder:font-semibold",
          isSubmitting && "bg-slate-100 text-slate-500 cursor-wait",
        )}
      />

      {isSubmitting && (
        <Loader
          size={16}
          className="absolute right-3 text-slate-400 animate-spin"
        />
      )}
    </div>
  )
}
