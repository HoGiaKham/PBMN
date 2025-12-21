"use client"

import { useEffect, useRef, useState } from "react"
import { TbMail, TbMessage, TbMessageCircleExclamation, TbMessageSearch } from "react-icons/tb"
import FilterButton, { FilterDropdownItem } from "./FilterButton"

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
    if (selectedType === "inbox") return "Cuộc trò chuyện"
    if (selectedType === "comment") return "Bình luận trên bài viết"
    return "Tất cả"
  }

  const hasActiveFilter = selectedType !== undefined && selectedType !== null

  return (
    <div className="relative inline-block group" ref={dropdownRef}>
      {/* Icon Button */}
      <FilterButton
        icon={<TbMessageSearch />}
        hasActiveFilter={hasActiveFilter}
        onClick={() => setIsOpen(!isOpen)}
      />

      {/* Tooltip */}
      {!isOpen && (
        <p className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2 py-1 bg-slate-900 text-white text-[0.75rem] rounded whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
          {hasActiveFilter ? `Loại: ${getDisplayLabel()}` : "Lọc theo loại hội thoại"}
        </p>
      )}

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-[200px] bg-white border border-line rounded-md shadow-lg z-50">
          <div className="p-2 space-y-1">
            <FilterDropdownItem
              icon={<TbMail />}
              isActive={!hasActiveFilter}
              onClick={() => handleSelect(undefined)}
            >
              Tất cả
            </FilterDropdownItem>

            <FilterDropdownItem
              icon={<TbMessage />}
              isActive={selectedType === "inbox"}
              onClick={() => handleSelect("inbox")}
            >
              Cuộc trò chuyện
            </FilterDropdownItem>

            <FilterDropdownItem
              icon={<TbMessageCircleExclamation />}
              isActive={selectedType === "comment"}
              onClick={() => handleSelect("comment")}
            >
              Bình luận
            </FilterDropdownItem>
          </div>
        </div>
      )}
    </div>
  )
}

