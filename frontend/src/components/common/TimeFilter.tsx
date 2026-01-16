"use client"

import { LuCalendar } from "react-icons/lu"
import { useState, useRef, useEffect } from "react"
import { DateRangePicker } from "react-date-range"
import { viCustom } from "@/lib/server/formatLocale"
import { startOfDay, startOfNextDay, formatDate } from "@/lib/server/formatDate"
import "react-date-range/dist/styles.css"
import "react-date-range/dist/theme/default.css"
import type { TimePreset } from "@/components/common/chat/conversation-filter/types"
import clsx from "clsx"

interface TimeFilterProps {
  selectedPreset: TimePreset
  selectedFromDate: Date | null
  selectedToDate: Date | null
  onTimeRangeChange: (preset: TimePreset, from: Date | null, to: Date | null) => void
  position?: "left" | "right" // Vị trí dropdown: left (mặc định) hoặc right
  containerClassName?: string // Custom className cho container
  buttonClassName?: string // Custom className cho button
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

export default function TimeFilter({
  selectedPreset,
  selectedFromDate,
  selectedToDate,
  onTimeRangeChange,
  position = "left",
  containerClassName,
  buttonClassName,
}: TimeFilterProps) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Display Range: Dữ liệu hiển thị cho user (inclusive)
  const [displayRange, setDisplayRange] = useState<{
    from: Date | null
    to: Date | null
  }>({
    from: null,
    to: null,
  })

  // State cho DateRangePicker component
  const [dateRange, setDateRange] = useState([
    {
      startDate: new Date(),
      endDate: new Date(),
      key: "selection",
    },
  ])

  // Initialize với preset "today" khi mount (nếu không có props)
  // CHỈ chạy 1 lần khi mount, check props trong effect để tránh duplicate
  const initializedRef = useRef(false)
  useEffect(() => {
    // Nếu đã init, skip
    if (initializedRef.current) return
    
    // Nếu đã có props từ parent (từ localStorage), không cần init
    if (selectedPreset || selectedFromDate || selectedToDate) {
      initializedRef.current = true
      return
    }
    
    // Chỉ init nếu thực sự không có props
    initializedRef.current = true
    const now = new Date()
    const displayFrom = startOfDay(now)
    const displayTo = startOfDay(now)
    const value = displayToBackend(displayFrom, displayTo)
    
    setDisplayRange({ from: displayFrom, to: displayTo })
    setDateRange([
      {
        startDate: displayFrom,
        endDate: displayTo,
        key: "selection",
      },
    ])
    
    // Chỉ gọi onTimeRangeChange khi thực sự cần init (không có props)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    onTimeRangeChange("today", value.from, value.to)
  }, []) // Chỉ chạy khi mount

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
      setDisplayRange(display)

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

      case "last30days": {
        const start = new Date(now)
        start.setDate(start.getDate() - 29) // 30 ngày: today - 29 days ago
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

      case "previousWeek": {
        // Tuần trước: từ thứ 2 đến chủ nhật
        const currentDay = now.getDay()
        const diff = currentDay === 0 ? -6 : 1 - currentDay
        const thisMonday = new Date(now)
        thisMonday.setDate(thisMonday.getDate() + diff)
        const lastSunday = new Date(thisMonday)
        lastSunday.setDate(lastSunday.getDate() - 1)
        const lastMonday = new Date(lastSunday)
        lastMonday.setDate(lastMonday.getDate() - 6)
        displayFrom = startOfDay(lastMonday)
        displayTo = startOfDay(lastSunday)
        break
      }

      case "month": {
        // Tháng này: từ ngày 1 đến hôm nay
        displayFrom = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)
        displayTo = startOfDay(now)
        break
      }

      case "previousMonth": {
        // Tháng trước: từ ngày 1 đến ngày cuối cùng của tháng trước
        const start = new Date(now.getFullYear(), now.getMonth() - 1, 1)
        const end = new Date(now.getFullYear(), now.getMonth(), 0) // Ngày cuối của tháng trước
        displayFrom = startOfDay(start)
        displayTo = startOfDay(end)
        break
      }

      default:
        displayFrom = null
        displayTo = null
    }

    // Convert Display Range → Value Range (backend range exclusive)
    const value = displayToBackend(displayFrom, displayTo)

    // Update state
    setDisplayRange({ from: displayFrom, to: displayTo })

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
    setDisplayRange({ from: null, to: null })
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

      // Update state
      setDisplayRange({ from: displayFrom, to: displayTo })

      // Gửi Value Range xuống parent
      onTimeRangeChange("custom", value.from, value.to)
    }
  }


  const presetOptions: PresetOption[] = [
    { id: "today", label: "Hôm nay" },
    { id: "yesterday", label: "Hôm qua" },
    { id: "last7days", label: "7 ngày gần đây" },
    { id: "last30days", label: "30 ngày gần đây" },
    { id: "week", label: "Tuần này" },
    { id: "previousWeek", label: "Tuần trước" },
    { id: "month", label: "Tháng này" },
    { id: "previousMonth", label: "Tháng trước" },
  ]

  const hasActiveFilter = selectedPreset !== null

  // Format hiển thị: CHỈ dùng Display Range, format dd-mm-yyyy
  const formatDateRange = () => {
    if (!displayRange.from || !displayRange.to) return "Tất cả"

    const from = formatDate(displayRange.from, 'dd/MM/yyyy')
    const to = formatDate(displayRange.to, 'dd/MM/yyyy')

    // Luôn hiển thị "from - to" (không gộp thành 1 ngày)
    return `${from} - ${to}`
  }

  return (
    <div className={clsx("relative w-full", containerClassName)} ref={dropdownRef}>
      {/* Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          "inline-flex items-center w-full gap-2 px-3 py-2 rounded-sm border text-sm font-medium transition-colors",
          hasActiveFilter
            ? "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
            : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50",
          buttonClassName,
        )}
        title="Lọc theo thời gian"
      >
        <LuCalendar className="w-4 h-4" />
        <span>{formatDateRange()}</span>
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div
          className={`absolute ${position === "right" ? "right-0" : "left-0"} top-full mt-2 bg-white border border-line rounded-lg shadow-lg z-[200] flex overflow-hidden`}
        >
          {/* Left Panel - Preset Options */}
          <div className="w-[160px] border-r border-line bg-slate-50">
            <div className="px-3 py-3 border-b border-line bg-white">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">Lọc nhanh</span>
              </div>
            </div>

            <div className="p-2 space-y-1">
              {/* Nút Bỏ chọn */}
              <button
                type="button"
                onClick={handleClearAll}
                className="w-full text-left px-3 py-2.5 rounded text-[0.775rem] font-medium transition-colors border border-transparent text-slate-700 hover:bg-white hover:border hover:border-gray-200"
              >
                Bỏ chọn
              </button>

              {/* Preset Options */}
              {presetOptions.map((option) => {
                const isSelected = selectedPreset === option.id
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => handlePresetClick(option.id)}
                    className={`w-full text-left px-3 py-2.5 rounded text-[0.775rem] font-medium transition-colors border border-transparent ${isSelected
                      ? "bg-blue-50 text-blue-600 border-blue-200"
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
                  className="text-[0.65rem] text-blue-600 hover:text-blue-700 font-medium"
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
                rangeColors={["#3b82f6"]}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
