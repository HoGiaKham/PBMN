"use client"

import { useState, useRef, useEffect } from "react"
import FilterButton, { FilterDropdownItem } from "./FilterButton"
import { TbPhoneCheck, TbPhoneEnd } from "react-icons/tb"

interface ConversationPhoneFilterProps {
  hasPhone?: boolean
  onFilterChange: (hasPhone?: boolean) => void
}

export default function ConversationPhoneFilter({
  hasPhone,
  onFilterChange,
}: ConversationPhoneFilterProps) {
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

  const hasActiveFilter = hasPhone !== undefined

  const handleToggleHasPhone = () => {
    if (hasPhone === true) {
      onFilterChange(undefined)
    } else {
      onFilterChange(true)
    }
  }

  const handleToggleNoPhone = () => {
    if (hasPhone === false) {
      onFilterChange(undefined)
    } else {
      onFilterChange(false)
    }
  }

  const getDisplayLabel = () => {
    if (hasPhone === true) return "Có số điện thoại"
    if (hasPhone === false) return "Không có số điện thoại"
    return "Lọc theo số điện thoại"
  }

  return (
    <div className="relative inline-block group" ref={dropdownRef}>
      {/* Icon Button */}
      <div className="relative inline-block">
        <FilterButton
          icon={<TbPhoneCheck />}
          hasActiveFilter={hasActiveFilter}
          onClick={() => setIsOpen(!isOpen)}
        />
        {hasActiveFilter && (
          <span className="absolute -top-1 -right-1 w-2 h-2 bg-primary rounded-full pointer-events-none" />
        )}
      </div>

      {/* Tooltip */}
      {!isOpen && (
        <p className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2 py-1 bg-slate-900 text-white text-[0.75rem] rounded whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
          {getDisplayLabel()}
        </p>
      )}

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-[220px] bg-white border border-line rounded-md shadow-lg z-50">
          <div className="p-2 space-y-1">
            {/* Có số điện thoại */}
            <FilterDropdownItem
              icon={<TbPhoneCheck />}
              isActive={hasPhone === true}
              onClick={handleToggleHasPhone}
            >
              Có số điện thoại
            </FilterDropdownItem>

            {/* Không có số điện thoại */}
            <FilterDropdownItem
              icon={<TbPhoneEnd />}
              isActive={hasPhone === false}
              onClick={handleToggleNoPhone}
            >
              Không có số điện thoại
            </FilterDropdownItem>
          </div>
        </div>
      )}
    </div>
  )
}

