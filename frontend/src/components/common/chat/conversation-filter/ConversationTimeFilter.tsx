"use client"

import { viCustom } from "@/lib/server/formatLocale"
import { useEffect, useRef, useState } from "react"
import { DateRangePicker } from "react-date-range"
import "react-date-range/dist/styles.css"
import "react-date-range/dist/theme/default.css"
import { TbClock } from "react-icons/tb"
import FilterButton from "./FilterButton"
import type { TimePreset } from "@/components/common/TimeFilter.types"
import { startOfDay, startOfNextDay } from "@/lib/server/formatDate"

interface ConversationTimeFilterProps {
  selectedPreset: TimePreset
  selectedFromDate: Date | null
  selectedToDate: Date | null
  onTimeRangeChange: (preset: TimePreset, from: Date | null, to: Date | null) => void
}

type PresetOption = {
  id: TimePreset
  label: string
}

// ============================================
// BACKEND RANGE HELPERS (KHÔNG BAO GIỜ ĐỔI)
// ============================================
// Backend luôn nhận: [fromInclusive, toExclusive)
// from: start of day (00:00:00)
// to: start of next day (00:00:00)
// Helper functions được import từ @/lib/server/formatDate

// ============================================
// MAPPING FUNCTIONS: UI ↔ Backend
// ============================================
// UI Range: [displayFrom, displayTo] (inclusive)
// Backend Range: [from, to) (exclusive)

/**
 * Convert Backend Range (exclusive) → Display Range (inclusive)
 * Backend: [from, to) → UI: [displayFrom, displayTo]
 */
const backendToDisplay = (
  backendFrom: Date | null,
  backendTo: Date | null,
): { from: Date | null; to: Date | null } => {
  if (!backendFrom || !backendTo) {
    return { from: null, to: null }
  }

  // Backend to is exclusive (next day), so subtract 1 day for display
  const displayTo = new Date(backendTo)
  displayTo.setDate(displayTo.getDate() - 1)

  return {
    from: backendFrom,
    to: startOfDay(displayTo),
  }
}

/**
 * Convert Display Range (inclusive) → Backend Range (exclusive)
 * UI: [displayFrom, displayTo] → Backend: [from, to)
 */
const displayToBackend = (
  displayFrom: Date | null,
  displayTo: Date | null,
): { from: Date | null; to: Date | null } => {
  if (!displayFrom || !displayTo) {
    return { from: null, to: null }
  }

  return {
    from: startOfDay(displayFrom),
    to: startOfNextDay(displayTo),
  }
}

export default function ConversationTimeFilter({
  selectedPreset,
  selectedFromDate,
  selectedToDate,
  onTimeRangeChange,
}: ConversationTimeFilterProps) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // State cho DateRangePicker component
  const [dateRange, setDateRange] = useState([
    {
      startDate: new Date(),
      endDate: new Date(),
      key: "selection",
    },
  ])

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

  // Sync từ props (value range) → display range
  // Khi component nhận props từ parent, convert value range → display range
  // CHỈ sync state nội bộ, KHÔNG trigger onTimeRangeChange (để tránh duplicate API calls)
  const syncedPropsRef = useRef<string>("")
  
  useEffect(() => {
    if (selectedFromDate && selectedToDate) {
      // Tạo key để check xem props đã thay đổi chưa
      const propsKey = `${selectedPreset}-${selectedFromDate.getTime()}-${selectedToDate.getTime()}`
      
      // Nếu props không đổi, skip (tránh re-render không cần thiết)
      if (syncedPropsRef.current === propsKey) {
        return
      }
      
      syncedPropsRef.current = propsKey
      
      const display = backendToDisplay(selectedFromDate, selectedToDate)

      // Update DateRangePicker
      setDateRange([
        {
          startDate: display.from!,
          endDate: display.to!,
          key: "selection",
        },
      ])
    } else if (!selectedFromDate && !selectedToDate) {
      // Nếu không có props, giữ nguyên state hiện tại (không reset)
      // Chỉ reset khi thực sự cần clear
      syncedPropsRef.current = ""
    }
  }, [selectedFromDate, selectedToDate, selectedPreset])

  const handlePresetClick = (preset: TimePreset) => {
    const now = new Date()
    let displayFrom: Date | null = null
    let displayTo: Date | null = null

    // Tính toán Display Range (inclusive) cho UI
    switch (preset) {
      case "today": {
        displayFrom = startOfDay(now)
        displayTo = startOfDay(now) // Cùng ngày
        break
      }

      case "yesterday": {
        const yesterday = new Date(now)
        yesterday.setDate(yesterday.getDate() - 1)
        displayFrom = startOfDay(yesterday)
        displayTo = startOfDay(yesterday) // Cùng ngày
        break
      }

      case "last7days": {
        const start = new Date(now)
        start.setDate(start.getDate() - 6) // 7 ngày: today - 6 days ago
        displayFrom = startOfDay(start)
        displayTo = startOfDay(now)
        break
      }

      case "week": {
        // Tuần này: từ thứ 2 đến hôm nay
        const currentDay = now.getDay()
        const diff = currentDay === 0 ? -6 : 1 - currentDay // Monday
        const monday = new Date(now)
        monday.setDate(monday.getDate() + diff)
        displayFrom = startOfDay(monday)
        displayTo = startOfDay(now)
        break
      }

      case "month": {
        // Tháng này: từ ngày 1 đến hôm nay
        displayFrom = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)
        displayTo = startOfDay(now)
        break
      }

      default:
        displayFrom = null
        displayTo = null
    }

    // Convert Display Range → Value Range (backend range exclusive)
    const value = displayToBackend(displayFrom, displayTo)

    // Update DateRangePicker
    if (displayFrom && displayTo) {
      setDateRange([
        {
          startDate: displayFrom,
          endDate: displayTo,
          key: "selection",
        },
      ])
    }

    // Gửi Value Range xuống parent
    onTimeRangeChange(preset, value.from, value.to)
  }

  const handleClearAll = () => {
    // Clear tất cả
    setDateRange([
      {
        startDate: new Date(),
        endDate: new Date(),
        key: "selection",
      },
    ])
    onTimeRangeChange(null, null, null)
  }

  const handleDateRangeChange = (ranges: any) => {
    const { selection } = ranges
    setDateRange([selection])

    if (selection.startDate && selection.endDate) {
      // User chọn range từ calendar → đây là Display Range (inclusive)
      const displayFrom = startOfDay(selection.startDate)
      const displayTo = startOfDay(selection.endDate)

      // Convert Display Range → Value Range (backend range exclusive)
      const value = displayToBackend(displayFrom, displayTo)

      // Gửi Value Range xuống parent
      onTimeRangeChange("custom", value.from, value.to)
    }
  }

  const presetOptions: PresetOption[] = [
    { id: "today", label: "Hôm nay" },
    { id: "yesterday", label: "Hôm qua" },
    { id: "last7days", label: "7 ngày gần đây" },
    { id: "week", label: "Tuần này" },
    { id: "month", label: "Tháng này" },
  ]

  const hasActiveFilter = selectedPreset !== null

  // Hàm lấy label hiển thị cho tooltip
  const getTimeFilterLabel = () => {
    if (!hasActiveFilter) return "Lọc theo thời gian"

    if (selectedPreset === "custom") {
      if (selectedFromDate && selectedToDate) {
        const formatDate = (date: Date) => {
          return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`
        }
        return `Tùy chỉnh: ${formatDate(selectedFromDate)} - ${formatDate(selectedToDate)}`
      }
      return "Tùy chỉnh"
    }

    const presetOption = presetOptions.find((opt) => opt.id === selectedPreset)
    return presetOption ? `Thời gian: ${presetOption.label}` : "Lọc theo thời gian"
  }

  return (
    <div className="relative inline-block group" ref={dropdownRef}>
      {/* Icon Button */}
      <FilterButton
        icon={<TbClock />}
        hasActiveFilter={hasActiveFilter}
        onClick={() => setIsOpen(!isOpen)}
      />

      {/* Tooltip */}
      {!isOpen && (
        <p className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2 py-1 bg-slate-900 text-white text-[0.75rem] rounded whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
          {getTimeFilterLabel()}
        </p>
      )}

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 bg-white border border-line rounded-df shadow-lg z-50 flex">
          {/* Left Panel - Preset Options */}
          <div className="w-[160px] border-r border-line bg-slate-50">
            <div className="px-3 py-3 border-b border-line bg-white">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">Lọc nhanh</span>
                {hasActiveFilter && selectedPreset !== "custom" && (
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="text-[0.7rem] text-red-600 hover:text-red-700 font-medium"
                  >
                    Xóa
                  </button>
                )}
              </div>
            </div>

            <div className="p-2">
              {presetOptions.map((option) => {
                const isSelected = selectedPreset === option.id
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => handlePresetClick(option.id)}
                    className={`w-full text-left px-2.5 py-2 rounded text-xs font-medium border border-transparent transition-colors mb-1 ${
                      isSelected
                        ? "bg-red-50 text-red-600 border-red-200"
                        : "text-slate-700 hover:bg-white hover:border hover:border-gray-200"
                    }`}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Right Panel - Calendar */}
          <div className="bg-white">
            <div className="flex items-center justify-between px-4 py-3 border-b border-line">
              <span className="text-xs font-semibold text-slate-700">
                Tùy chỉnh khoảng thời gian
              </span>
              {selectedPreset === "custom" && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-[0.7rem] text-red-600 hover:text-red-700 font-medium"
                >
                  Xóa
                </button>
              )}
            </div>

            <div className="custom-time-filter-calendar">
              <DateRangePicker
                ranges={dateRange}
                onChange={handleDateRangeChange}
                moveRangeOnFirstSelection={false}
                months={2}
                direction="horizontal"
                locale={viCustom}
                rangeColors={["#ef4444"]}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
