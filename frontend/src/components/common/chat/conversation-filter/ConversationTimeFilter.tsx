"use client"

import { LuClock as Clock } from "react-icons/lu"
import { useState, useRef, useEffect } from "react"
import { DateRangePicker } from "react-date-range"
import { viCustom } from "@/lib/server/formatLocale"
import "react-date-range/dist/styles.css"
import "react-date-range/dist/theme/default.css"
import type { TimePreset } from "./types"
import FilterButton from "./FilterButton"
import { TbClock } from "react-icons/tb"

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

export default function ConversationTimeFilter({
  selectedPreset,
  selectedFromDate,
  selectedToDate,
  onTimeRangeChange,
}: ConversationTimeFilterProps) {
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

      case "tomorrow":
        from = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0)
        to = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 23, 59, 59, 999)
        break

      case "week":
        const currentDay = now.getDay()
        const diff = currentDay === 0 ? -6 : 1 - currentDay
        from = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff, 0, 0, 0, 0)
        to = new Date()
        break

      case "month":
        from = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)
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
    { id: "tomorrow", label: "Ngày mai" },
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
                    className="text-[0.65rem] text-blue-600 hover:text-blue-700 font-medium"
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
                    className={`w-full text-left px-3 py-2.5 rounded text-xs font-medium transition-colors mb-1 ${isSelected
                        ? "bg-red-50 text-red-600 border border-red-200"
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
                rangeColors={["#ef4444"]}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
