"use client"

import { Tag } from "@/features/conversation-tags"
import { useConversationsContext } from "@/context/ConversationsContext"
import clsx from "clsx"
import { useState, useMemo } from "react"
import { LuTag as TagIcon } from "react-icons/lu"

export default function ConversationTagsSelector() {
  const [isOpen, setIsOpen] = useState(false)
  const { selectedConversation, handleAssignTag, handleUnassignTag, allTags } = useConversationsContext()

  // Lấy assigned tags từ selected conversation
  const assignedTags = useMemo(() => {
    return selectedConversation?.tags || []
  }, [selectedConversation])

  // Chỉ enable nếu có selected conversation
  const isEnabled = !!selectedConversation

  const isTagAssigned = (tagId: number) => assignedTags.some((t) => t.id === tagId)

  const toggleTag = async (tag: Tag) => {
    if (!selectedConversation) return

    if (isTagAssigned(tag.id)) {
      await handleUnassignTag(selectedConversation.id, tag.id)
    } else {
      await handleAssignTag(selectedConversation.id, tag.id)
    }
  }

  return (
    <div className="">
      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          "absolute z-[1] right-4 bottom-full translate-y-[1px] min-w-max flex items-center justify-between px-3 py-2 rounded-t-lg transition-all",
          "bg-white border border-line border-b-0 text-slate-700 hover:bg-slate-100",
        )}
      >
        <div className="flex items-center gap-2">
          <TagIcon className="w-4 h-4" />
          <span className="text-xs font-semibold">Gắn nhãn hội thoại</span>
        </div>
      </button>

      {/* Tags Panel - Only show when open */}
      {isOpen && (
        <div className="space-y-3 bg-white p-3 border border-line border-b-0 rounded-tl-lg">
          {/* Search */}
          {/* <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm thẻ hội thoại"
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div> */}

          {/* Tags list */}
          <div className="max-h-[250px] overflow-y-auto custom-scrollbar">
            {allTags.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-3">
                Chưa có tag
              </p>
            ) : (
              <div className="grid grid-cols-6 xl:grid-cols-8 gap-1">
                {allTags.map((tag) => {
                  const assigned = isTagAssigned(tag.id)
                  // Convert color to rgba để có thể điều chỉnh opacity
                  const colorHex = tag.color
                  const r = parseInt(colorHex.slice(1, 3), 16)
                  const g = parseInt(colorHex.slice(3, 5), 16)
                  const b = parseInt(colorHex.slice(5, 7), 16)
                  
                  return (
                    <label
                      key={tag.id}
                      className={clsx(
                        "flex items-center gap-2 px-2.5 py-1.5 cursor-pointer hover:opacity-90 transition-all rounded",
                        !isEnabled && "opacity-50 cursor-not-allowed",
                      )}
                      style={{
                        backgroundColor: assigned
                          ? tag.color
                          : `rgba(${r}, ${g}, ${b}, 0.3)`, // Màu nhạt khi chưa chọn
                      }}
                      onClick={(e) => {
                        if (!isEnabled) {
                          e.preventDefault()
                          return
                        }
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={assigned}
                        onChange={() => toggleTag(tag)}
                        disabled={!isEnabled}
                        className="sr-only"
                      />
                      <div
                        className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                        style={{
                          backgroundColor: assigned ? "white" : tag.color,
                        }}
                      />
                      <span
                        className={clsx(
                          "text-xs font-medium flex-1 line-clamp-1 text-left",
                          assigned ? "text-white" : "text-slate-700",
                        )}
                      >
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
