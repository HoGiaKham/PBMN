"use client"

import { LuCalendar } from "react-icons/lu"
import { useState, useRef, useEffect } from "react"
import { DateRangePicker } from "react-date-range"
import { viCustom } from "@/lib/server/formatLocale"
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

  const [dateRange, setDateRange] = useState([
    {
      startDate: selectedFromDate || new Date(),
      endDate: selectedToDate || new Date(),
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

  // Update date range when external dates change
  useEffect(() => {
    if (selectedFromDate && selectedToDate) {
      setDateRange([
        {
          startDate: selectedFromDate,
          endDate: selectedToDate,
          key: "selection",
        },
      ])
    }
  }, [selectedFromDate, selectedToDate])

  const handlePresetClick = (preset: TimePreset) => {
    const now = new Date()
    let from: Date | null = null
    let to: Date | null = null

    switch (preset) {
      case "today":
        from = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
        to = new Date()
        break

      case "yesterday":
        from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0, 0)
        to = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59, 999)
        break

      case "week":
        const currentDay = now.getDay()
        const diff = currentDay === 0 ? -6 : 1 - currentDay
        from = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff, 0, 0, 0, 0)
        to = new Date()
        break

      case "previousWeek":
        from = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)
        to = new Date()
        break

      case "month":
        from = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)
        to = new Date()
        break

      case "previousMonth":
        from = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0)
        to = new Date(now.getFullYear(), now.getMonth() - 1, 30)
        break

      case "last7days":
        from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0)
        to = new Date()
        break

      case "last30days":
        from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29, 0, 0, 0, 0)
        to = new Date()
        break

      case null:
        from = null
        to = null
        break
    }

    onTimeRangeChange(preset, from, to)
  }

  const handleClearAll = () => {
    onTimeRangeChange(null, null, null)
    setDateRange([
      {
        startDate: new Date(),
        endDate: new Date(),
        key: "selection",
      },
    ])
  }

  const handleDateRangeChange = (ranges: any) => {
    const { selection } = ranges
    setDateRange([selection])

    if (selection.startDate && selection.endDate) {
      const from = new Date(selection.startDate)
      from.setHours(0, 0, 0, 0)
      const to = new Date(selection.endDate)
      to.setHours(23, 59, 59, 999)
      onTimeRangeChange("custom", from, to)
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

  const formatDateRange = () => {
    if (!selectedFromDate || !selectedToDate) return "Tất cả"
    const from = selectedFromDate.toLocaleDateString("vi-VN")
    const to = selectedToDate.toLocaleDateString("vi-VN")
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
          className={`absolute ${position === "right" ? "right-0" : "left-0"} top-full mt-2 bg-white border border-line rounded-lg shadow-lg z-50 flex overflow-hidden`}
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
                    className={`w-full text-left px-3 py-2.5 rounded text-[0.775rem] font-medium transition-colors border border-transparent ${
                      isSelected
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
