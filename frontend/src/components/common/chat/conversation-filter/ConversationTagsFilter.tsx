"use client"

import type { Tag } from "@/features/conversation-tags/types/tag.types"
import { useEffect, useRef, useState, useMemo } from "react"
import { BsTags } from "react-icons/bs"
import FilterButton from "./FilterButton"

interface ConversationTagsFilterProps {
  allTags: Tag[]
  selectedTagIds: string[]
  onTagsChange: (tagIds: string[]) => void
}

export default function ConversationTagsFilter({
  allTags,
  selectedTagIds,
  onTagsChange,
}: ConversationTagsFilterProps) {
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

  const handleToggleTag = (tagId: string) => {
    if (selectedTagIds.includes(tagId)) {
      onTagsChange(selectedTagIds.filter((id) => id !== tagId))
    } else {
      onTagsChange([...selectedTagIds, tagId])
    }
  }

  const handleClearAll = () => {
    onTagsChange([])
  }

  const hasActiveFilter = selectedTagIds.length > 0

  // Lấy tên tags đã chọn để hiển thị trong tooltip
  const selectedTagNames = useMemo(() => {
    return selectedTagIds
      .map((id) => allTags.find((tag) => tag.globalKey === id)?.name)
      .filter(Boolean)
      .slice(0, 3) // Chỉ hiển thị 3 tags đầu
  }, [selectedTagIds, allTags])

  return (
    <div className="relative inline-block group" ref={dropdownRef}>
      {/* Icon Button with Badge */}
      <FilterButton
        icon={<BsTags />}
        hasActiveFilter={hasActiveFilter}
        onClick={() => setIsOpen(!isOpen)}
        activeCount={selectedTagIds.length}
      />

      {/* Tooltip */}
      {!isOpen && (
        <p className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2 py-1 bg-slate-900 text-white text-[0.75rem] rounded whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
          {hasActiveFilter
            ? `Tags: ${selectedTagNames.join(", ")}${selectedTagIds.length > 3 ? ` +${selectedTagIds.length - 3}` : ""}`
            : "Lọc theo tags"}
        </p>
      )}

      {/* Dropdown with Checkboxes - Open to the right */}
      {isOpen && (
        <div className="absolute left-0 top-full mt-2 w-[250px] bg-white border border-line rounded-df shadow-lg z-50 max-h-[320px] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-3 py-2 border-b border-line bg-slate-50">
            <span className="text-xs font-semibold text-slate-700">Lọc theo tags</span>
            {selectedTagIds.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="text-xs text-blue-600 hover:text-blue-700 font-medium"
              >
                Xóa tất cả
              </button>
            )}
          </div>

          {/* Tags List */}
          <div className="overflow-y-auto flex-1 custom-scrollbar">
            {allTags.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-500">Chưa có tags nào</div>
            ) : (
              <div className="p-2">
                {allTags.map((tag) => {
                  const isSelected = selectedTagIds.includes(tag.globalKey)
                  return (
                    <label
                      key={tag.id}
                      className="flex items-center gap-2.5 px-2 py-2 rounded hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      {/* Checkbox */}
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleTag(tag.globalKey)}
                        className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 focus:ring-2 cursor-pointer"
                      />

                      {/* Tag Color */}
                      <div
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: tag.color }}
                      />

                      {/* Tag Name */}
                      <span className="flex-1 text-xs font-medium text-slate-700">{tag.name}</span>
                    </label>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
