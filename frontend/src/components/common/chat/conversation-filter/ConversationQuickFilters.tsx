"use client"

import { LuPhone, LuPhoneMissed, LuView, LuBell, LuUser, LuFilter, LuCheck } from "react-icons/lu"
import { useState, useRef, useEffect, useMemo } from "react"
import clsx from "clsx"

interface ConversationQuickFiltersProps {
  filters: {
    unread?: boolean
    hasPhone?: boolean
    readByMe?: boolean
    assignedToMe?: boolean
  }
  onFilterChange: (updates: {
    unread?: boolean | undefined
    hasPhone?: boolean | undefined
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
    if (filters.hasPhone === true) count++
    if (filters.hasPhone === false) count++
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

  const handleToggleHasPhone = () => {
    if (filters.hasPhone === true) {
      onFilterChange({ hasPhone: undefined })
    } else {
      onFilterChange({ hasPhone: true })
    }
  }

  const handleToggleNoPhone = () => {
    if (filters.hasPhone === false) {
      onFilterChange({ hasPhone: undefined })
    } else {
      onFilterChange({ hasPhone: false })
    }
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
        <LuFilter className="w-[18px] h-[18px]" />
        {activeCount > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-blue-600 text-white text-[0.65rem] rounded-full flex items-center justify-center font-semibold">
            {activeCount}
          </span>
        )}
      </button>

      {/* Tooltip */}
      {!isOpen && (
        <p className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2 py-1 bg-slate-900 text-white text-[0.75rem] rounded whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
          {hasActiveFilter ? `${activeCount} bộ lọc đang áp dụng` : "Bộ lọc nhanh"}
        </p>
      )}

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-[240px] bg-white border border-line rounded-md shadow-lg z-50">
          <div className="p-2">
            {/* Chưa đọc */}
            <button
              type="button"
              onClick={handleToggleUnread}
              className={clsx(
                "w-full flex items-center gap-2 px-3 py-2 text-left rounded-md transition-colors text-[0.85rem]",
                filters.unread === true
                  ? "bg-blue-50 text-blue-900 font-medium"
                  : "text-slate-700 hover:bg-slate-50",
              )}
            >
              <LuBell className="w-4 h-4 shrink-0" />
              <span className="flex-1">Chưa đọc</span>
              {filters.unread === true && (
                <span className="w-2 h-2 bg-blue-600 rounded-full shrink-0" />
              )}
            </button>

            {/* Đã đọc */}
            <button
              type="button"
              onClick={handleToggleRead}
              className={clsx(
                "w-full flex items-center gap-2 px-3 py-2 text-left rounded-md transition-colors text-[0.85rem] mt-1",
                filters.unread === false
                  ? "bg-blue-50 text-blue-900 font-medium"
                  : "text-slate-700 hover:bg-slate-50",
              )}
            >
              <LuCheck className="w-4 h-4 shrink-0" />
              <span className="flex-1">Đã đọc</span>
              {filters.unread === false && (
                <span className="w-2 h-2 bg-blue-600 rounded-full shrink-0" />
              )}
            </button>

            {/* Có số điện thoại */}
            <button
              type="button"
              onClick={handleToggleHasPhone}
              className={clsx(
                "w-full flex items-center gap-2 px-3 py-2 text-left rounded-md transition-colors text-[0.85rem] mt-1",
                filters.hasPhone === true
                  ? "bg-blue-50 text-blue-900 font-medium"
                  : "text-slate-700 hover:bg-slate-50",
              )}
            >
              <LuPhone className="w-4 h-4 shrink-0" />
              <span className="flex-1">Có số điện thoại</span>
              {filters.hasPhone === true && (
                <span className="w-2 h-2 bg-blue-600 rounded-full shrink-0" />
              )}
            </button>

            {/* Không có số điện thoại */}
            <button
              type="button"
              onClick={handleToggleNoPhone}
              className={clsx(
                "w-full flex items-center gap-2 px-3 py-2 text-left rounded-md transition-colors text-[0.85rem] mt-1",
                filters.hasPhone === false
                  ? "bg-blue-50 text-blue-900 font-medium"
                  : "text-slate-700 hover:bg-slate-50",
              )}
            >
              <LuPhoneMissed className="w-4 h-4 shrink-0" />
              <span className="flex-1">Không có số điện thoại</span>
              {filters.hasPhone === false && (
                <span className="w-2 h-2 bg-blue-600 rounded-full shrink-0" />
              )}
            </button>

            {/* Tin nhắn tôi đã xem */}
            <button
              type="button"
              onClick={handleToggleReadByMe}
              className={clsx(
                "w-full flex items-center gap-2 px-3 py-2 text-left rounded-md transition-colors text-[0.85rem] mt-1",
                filters.readByMe
                  ? "bg-blue-50 text-blue-900 font-medium"
                  : "text-slate-700 hover:bg-slate-50",
              )}
            >
              <LuView className="w-4 h-4 shrink-0" />
              <span className="flex-1">Tin nhắn tôi đã xem</span>
              {filters.readByMe && (
                <span className="w-2 h-2 bg-blue-600 rounded-full shrink-0" />
              )}
            </button>

            {/* Hội thoại gán cho tôi */}
            <button
              type="button"
              onClick={handleToggleAssignedToMe}
              className={clsx(
                "w-full flex items-center gap-2 px-3 py-2 text-left rounded-md transition-colors text-[0.85rem] mt-1",
                filters.assignedToMe
                  ? "bg-blue-50 text-blue-900 font-medium"
                  : "text-slate-700 hover:bg-slate-50",
              )}
            >
              <LuUser className="w-4 h-4 shrink-0" />
              <span className="flex-1">Hội thoại gán cho tôi</span>
              {filters.assignedToMe && (
                <span className="w-2 h-2 bg-blue-600 rounded-full shrink-0" />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

