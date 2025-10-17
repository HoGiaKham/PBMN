"use client"

import clsx from "clsx"
import { Search, X } from "lucide-react"
import { useState } from "react"

interface ConversationSearchProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}

export default function ConversationSearch({
  value,
  onChange,
  placeholder = "Tìm kiếm cuộc hội thoại...",
  className,
}: ConversationSearchProps) {
  const [isFocused, setIsFocused] = useState(false)

  const handleClear = () => {
    onChange("")
  }

  return (
    <div className={clsx("relative", className)}>
      <div
        className={clsx(
          "flex items-center gap-2 px-3 h-[38px] border rounded transition-colors",
          isFocused
            ? "border-blue-700 bg-white shadow-sm"
            : "border-gray-300 hover:bg-gray-50"
        )}
      >
        <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          className="flex-1 bg-transparent text-[0.8rem] leading-none placeholder:text-gray-500 focus:outline-none"
        />
        {value && (
          <button
            onClick={handleClear}
            className="p-1 hover:bg-gray-200 rounded-full transition-colors flex-shrink-0"
            type="button"
          >
            <X className="w-3.5 h-3.5 text-gray-400" />
          </button>
        )}
      </div>
    </div>
  )
}
