"use client"

import { LuMegaphone, LuX } from "react-icons/lu"
import { useState, useRef, useEffect, useCallback } from "react"
import clsx from "clsx"

interface ConversationAdIdFilterProps {
  selectedAdIds: string[]
  onAdIdsChange: (adIds: string[]) => void
}

export default function ConversationAdIdFilter({
  selectedAdIds,
  onAdIdsChange,
}: ConversationAdIdFilterProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [adIdInput, setAdIdInput] = useState("")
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

  const handleAdIdSubmit = useCallback(() => {
    const trimmedInput = adIdInput.trim()
    if (!trimmedInput) return

    // Parse input: có thể là comma-separated hoặc single value
    const newAdIds = trimmedInput
      .split(",")
      .map((id) => id.trim())
      .filter((id) => id.length > 0)

    // Merge với adIds hiện tại, loại bỏ trùng lặp
    const updatedAdIds = Array.from(new Set([...selectedAdIds, ...newAdIds]))
    onAdIdsChange(updatedAdIds)
    setAdIdInput("")
  }, [adIdInput, selectedAdIds, onAdIdsChange])

  const handleAdIdRemove = useCallback(
    (adIdToRemove: string) => {
      const updatedAdIds = selectedAdIds.filter((id: string) => id !== adIdToRemove)
      onAdIdsChange(updatedAdIds)
    },
    [selectedAdIds, onAdIdsChange],
  )

  const handleAdIdClear = useCallback(() => {
    setAdIdInput("")
    onAdIdsChange([])
    setIsOpen(false)
  }, [onAdIdsChange])

  const hasActiveFilter = selectedAdIds.length > 0

  return (
    <div className="relative inline-block group" ref={dropdownRef}>
      {/* Icon Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          "relative w-[38px] h-[38px] border rounded-md flex items-center justify-center transition-colors",
          hasActiveFilter
            ? "bg-primary-bg text-primary border-primary hover:bg-primary/10"
            : "bg-white text-slate-700 border-line hover:bg-slate-50",
        )}
      >
        <LuMegaphone className="w-[18px] h-[18px]" />
        {hasActiveFilter && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary text-white text-[0.65rem] rounded-full flex items-center justify-center font-semibold">
            {selectedAdIds.length}
          </span>
        )}
      </button>

      {/* Tooltip */}
      {!isOpen && (
        <p className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2 py-1 bg-slate-900 text-white text-[0.75rem] rounded whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
          {hasActiveFilter
            ? `Ad IDs: ${selectedAdIds.join(", ")}`
            : "Lọc theo ID quảng cáo"}
        </p>
      )}

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-[320px] bg-white border border-line rounded-md shadow-lg z-50">
          <div className="p-3 border-b border-line">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[0.85rem] font-semibold text-slate-700">
                  Lọc theo ID quảng cáo
                </div>
                <div className="text-[0.75rem] text-slate-500 mt-1">
                  Nhập nhiều ID cách nhau bằng dấu phẩy
                </div>
              </div>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={handleAdIdClear}
                  className="text-[0.75rem] text-primary hover:text-primary-dark font-medium"
                >
                  Xóa tất cả
                </button>
              )}
            </div>
          </div>
          <div className="p-3">
            {/* Hiển thị danh sách adIds hiện tại */}
            {hasActiveFilter && (
              <div className="mb-3">
                <div className="text-[0.75rem] text-slate-600 mb-2 font-medium">
                  Ad IDs đã chọn ({selectedAdIds.length}):
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedAdIds.map((adId: string) => (
                    <div
                      key={adId}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-primary-bg text-primary text-[0.75rem] rounded-md border border-primary/20"
                    >
                      <span className="font-mono">{adId}</span>
                      <button
                        type="button"
                        onClick={() => handleAdIdRemove(adId)}
                        className="hover:bg-primary/10 rounded-full p-0.5 transition-colors"
                        title="Xóa"
                      >
                        <LuX className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <input
              type="text"
              value={adIdInput}
              onChange={(e) => setAdIdInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleAdIdSubmit()
                } else if (e.key === "Escape") {
                  setIsOpen(false)
                }
              }}
              placeholder="Nhập ID quảng cáo (cách nhau bằng dấu phẩy)"
              className="w-full px-3 py-2 border border-line rounded-md text-[0.85rem] focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              autoFocus
            />
            <div className="flex items-center gap-2 mt-3">
              <button
                type="button"
                onClick={handleAdIdSubmit}
                className="flex-1 px-3 py-1.5 bg-primary text-white text-[0.8rem] rounded-md hover:bg-primary-dark transition-colors font-medium"
              >
                Thêm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

