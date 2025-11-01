"use client"

import clsx from "clsx"
import { LuSearch as Search, LuX as X } from "react-icons/lu"
import { useState, useRef, useEffect } from "react"

interface ConversationSearchProps {
  value: string
  onChange: (value: string) => void
  onSearch?: (value: string) => void
  placeholder?: string
  className?: string
}

export default function ConversationSearch({
  value,
  onChange,
  onSearch,
  placeholder = "Tìm kiếm cuộc hội thoại...",
  className,
}: ConversationSearchProps) {
  const [isFocused, setIsFocused] = useState(false)
  const [inputValue, setInputValue] = useState(value)
  const inputRef = useRef<HTMLInputElement>(null)

  // Sync inputValue với value từ props (khi value thay đổi từ bên ngoài)
  useEffect(() => {
    setInputValue(value)
  }, [value])

  const handleClear = () => {
    setInputValue("")
    onChange("")
    onSearch?.("")
  }

  const handleSearch = () => {
    onSearch?.(inputValue)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault()
      handleSearch()
    }
  }

  const handleSearchIconClick = () => {
    handleSearch()
  }

  return (
    <div className={clsx("relative", className)}>
      <div
        className={clsx(
          "flex items-center gap-2 px-3 h-[38px] border rounded transition-colors",
          isFocused ? "border-blue-700 bg-white shadow-sm" : "border-gray-300 hover:bg-gray-50",
        )}
      >
        <button
          type="button"
          onClick={handleSearchIconClick}
          className="p-1 hover:bg-gray-200 rounded transition-colors flex-shrink-0"
        >
          <Search className="w-4 h-4 text-gray-400" />
        </button>
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          className="flex-1 bg-transparent text-[0.8rem] leading-none placeholder:text-gray-500 focus:outline-none"
        />
        {inputValue && (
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
