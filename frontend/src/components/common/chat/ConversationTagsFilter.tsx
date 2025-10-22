"use client"

import { Tag } from "@/features/conversation-tags/types/tag.types"
import { Filter } from "lucide-react"
import { useState, useRef, useEffect } from "react"

interface ConversationTagsFilterProps {
  allTags: Tag[]
  selectedTagIds: number[]
  onTagsChange: (tagIds: number[]) => void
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

  const handleToggleTag = (tagId: number) => {
    if (selectedTagIds.includes(tagId)) {
      onTagsChange(selectedTagIds.filter((id) => id !== tagId))
    } else {
      onTagsChange([...selectedTagIds, tagId])
    }
  }

  const handleClearAll = () => {
    onTagsChange([])
  }

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      {/* Icon Button with Badge */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative w-[36px] h-[36px] bg-white text-slate-700 border border-gray-200 rounded-df flex items-center justify-center hover:bg-gray-100 transition-colors"
        title="Lọc theo tags"
      >
        <Filter size={18} />
        {selectedTagIds.length > 0 && (
          <div className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-blue-600 text-white rounded-full flex items-center justify-center text-[0.65rem] font-bold">
            {selectedTagIds.length}
          </div>
        )}
      </button>

      {/* Dropdown with Checkboxes */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-[250px] bg-white border border-line rounded-df shadow-lg z-50 max-h-[320px] flex flex-col">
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
                  const isSelected = selectedTagIds.includes(tag.id)
                  return (
                    <label
                      key={tag.id}
                      className="flex items-center gap-2.5 px-2 py-2 rounded hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      {/* Checkbox */}
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleTag(tag.id)}
                        className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 focus:ring-2 cursor-pointer"
                      />
                      
                      {/* Tag Color */}
                      <div
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: tag.color }}
                      />
                      
                      {/* Tag Name */}
                      <span className="flex-1 text-xs font-medium text-slate-700">
                        {tag.name}
                      </span>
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

