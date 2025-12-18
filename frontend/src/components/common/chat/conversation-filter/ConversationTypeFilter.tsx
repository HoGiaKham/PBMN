"use client"

import { IoMdMail } from "react-icons/io"
import { TbMessageCircleFilled } from "react-icons/tb"
import { useState, useRef, useEffect } from "react"
import clsx from "clsx"

interface ConversationTypeFilterProps {
  selectedType?: "inbox" | "comment" | null
  onTypeChange: (type: "inbox" | "comment" | undefined) => void
}

export default function ConversationTypeFilter({
  selectedType,
  onTypeChange,
}: ConversationTypeFilterProps) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isOpen])

  const handleSelect = (type: "inbox" | "comment" | undefined) => {
    onTypeChange(type)
    setIsOpen(false)
  }

  const getDisplayLabel = () => {
    if (selectedType === "inbox") return "Inbox"
    if (selectedType === "comment") return "Comment"
    return "Tất cả"
  }

  const hasActiveFilter = selectedType !== undefined && selectedType !== null

  return (
    <div className="relative inline-block group" ref={dropdownRef}>
      {/* Icon Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          "relative w-[38px] h-[38px] border rounded-md flex items-center justify-center transition-colors",
          hasActiveFilter
            ? "bg-blue-100 text-blue-900 border-blue-200 hover:bg-blue-200"
            : "bg-white text-slate-700 border-line hover:bg-slate-50",
        )}
      >
        {selectedType === "comment" ? (
          <TbMessageCircleFilled className="w-[18px] h-[18px]" />
        ) : (
          <IoMdMail className="w-[18px] h-[18px]" />
        )}
      </button>

      {/* Tooltip */}
      {!isOpen && (
        <p className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2 py-1 bg-slate-900 text-white text-[0.75rem] rounded whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
          {hasActiveFilter ? `Loại: ${getDisplayLabel()}` : "Lọc theo loại hội thoại"}
        </p>
      )}

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-[200px] bg-white border border-line rounded-md shadow-lg z-50">
          <div className="p-2">
            <button
              type="button"
              onClick={() => handleSelect(undefined)}
              className={clsx(
                "w-full flex items-center gap-2 px-3 py-2 text-left rounded-md transition-colors text-[0.85rem]",
                !hasActiveFilter
                  ? "bg-blue-50 text-blue-900 font-medium"
                  : "text-slate-700 hover:bg-slate-50",
              )}
            >
              <div className="flex items-center gap-2">
                <IoMdMail className="w-4 h-4" />
                <TbMessageCircleFilled className="w-4 h-4" />
              </div>
              <span>Tất cả</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect("inbox")}
              className={clsx(
                "w-full flex items-center gap-2 px-3 py-2 text-left rounded-md transition-colors text-[0.85rem] mt-1",
                selectedType === "inbox"
                  ? "bg-blue-50 text-blue-900 font-medium"
                  : "text-slate-700 hover:bg-slate-50",
              )}
            >
              <IoMdMail className="w-4 h-4" />
              <span>Inbox</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect("comment")}
              className={clsx(
                "w-full flex items-center gap-2 px-3 py-2 text-left rounded-md transition-colors text-[0.85rem] mt-1",
                selectedType === "comment"
                  ? "bg-blue-50 text-blue-900 font-medium"
                  : "text-slate-700 hover:bg-slate-50",
              )}
            >
              <TbMessageCircleFilled className="w-4 h-4" />
              <span>Comment</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

