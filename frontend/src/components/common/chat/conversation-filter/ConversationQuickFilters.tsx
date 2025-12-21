"use client"

import { useState, useRef, useEffect, useMemo } from "react"
import FilterButton, { FilterDropdownItem } from "./FilterButton"
import { TbFilter, TbMessageUser, TbTagPlus, TbBellExclamation, TbBellCheck } from "react-icons/tb"

interface ConversationQuickFiltersProps {
  filters: {
    unread?: boolean
    readByMe?: boolean
    assignedToMe?: boolean
  }
  onFilterChange: (updates: {
    unread?: boolean | undefined
    readByMe?: boolean | undefined
    assignedToMe?: boolean | undefined
  }) => void
}

export default function ConversationQuickFilters({
  filters,
  onFilterChange,
}: ConversationQuickFiltersProps) {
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

  // Đếm số lượng filter đang active
  const activeCount = useMemo(() => {
    let count = 0
    if (filters.unread === true) count++
    if (filters.unread === false) count++
    if (filters.readByMe) count++
    if (filters.assignedToMe) count++
    return count
  }, [filters])

  const hasActiveFilter = activeCount > 0

  const handleToggleUnread = () => {
    onFilterChange({ unread: filters.unread === true ? undefined : true })
  }

  const handleToggleRead = () => {
    onFilterChange({ unread: filters.unread === false ? undefined : false })
  }

  const handleToggleReadByMe = () => {
    onFilterChange({ readByMe: filters.readByMe ? undefined : true })
  }

  const handleToggleAssignedToMe = () => {
    onFilterChange({ assignedToMe: filters.assignedToMe ? undefined : true })
  }

  return (
    <div className="relative inline-block group" ref={dropdownRef}>
      {/* Icon Button */}
      <FilterButton
        icon={<TbFilter />}
        hasActiveFilter={hasActiveFilter}
        onClick={() => setIsOpen(!isOpen)}
        activeCount={activeCount}
      />

      {/* Tooltip */}
      {!isOpen && (
        <p className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2 py-1 bg-slate-900 text-white text-[0.75rem] rounded whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
          {hasActiveFilter ? `${activeCount} bộ lọc đang áp dụng` : "Bộ lọc nhanh"}
        </p>
      )}

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-[220px] bg-white border border-line rounded-md shadow-lg z-50">
          <div className="p-2 space-y-1">
            {/* Chưa đọc */}
            <FilterDropdownItem
              icon={<TbBellExclamation />}
              isActive={filters.unread === true}
              onClick={handleToggleUnread}
            >
              Chưa đọc
            </FilterDropdownItem>

            {/* Đã đọc */}
            <FilterDropdownItem
              icon={<TbBellCheck />}
              isActive={filters.unread === false}
              onClick={handleToggleRead}
            >
              Đã đọc
            </FilterDropdownItem>

            {/* Tin nhắn tôi đã xem */}
            <FilterDropdownItem
              icon={<TbMessageUser />}
              isActive={filters.readByMe === true}
              onClick={handleToggleReadByMe}
            >
              Tin nhắn tôi đã xem
            </FilterDropdownItem>

            {/* Hội thoại gán cho tôi */}
            <FilterDropdownItem
              icon={<TbTagPlus />}
              isActive={filters.assignedToMe === true}
              onClick={handleToggleAssignedToMe}
            >
              Hội thoại gán cho tôi
            </FilterDropdownItem>
          </div>
        </div>
      )}
    </div>
  )
}

