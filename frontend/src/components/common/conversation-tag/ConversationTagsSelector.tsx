"use client"

import { Tag as TagIcon, Search, X } from "lucide-react"
import { Tag } from "@/features/conversation-tags"
import clsx from "clsx"
import { useState } from "react"

interface ConversationTagsSelectorProps {
  allTags: Tag[]
  assignedTags: Tag[]
  onAssignTag: (tagId: number) => void
  onUnassignTag: (tagId: number) => void
}

export default function ConversationTagsSelector({
  allTags,
  assignedTags,
  onAssignTag,
  onUnassignTag,
}: ConversationTagsSelectorProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [isOpen, setIsOpen] = useState(false)

  const filteredTags = allTags.filter(tag =>
    tag.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const isTagAssigned = (tagId: number) => assignedTags.some(t => t.id === tagId)

  const toggleTag = (tag: Tag) => {
    if (isTagAssigned(tag.id)) {
      onUnassignTag(tag.id)
    } else {
      onAssignTag(tag.id)
    }
  }

  return (
    <div className="">
      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          "absolute right-4 bottom-full min-w-max flex items-center justify-between px-3 py-2 rounded-t-lg transition-all",
          "bg-white border border-line border-b-0 text-slate-700 hover:bg-slate-100"
        )}
      >
        <div className="flex items-center gap-2">
          <TagIcon className="w-4 h-4" />
          <span className="text-xs font-semibold">Gắn nhãn hội thoại</span>
        </div>
      </button>

      {/* Tags Panel - Only show when open */}
      {
        isOpen && (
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
              {filteredTags.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-3">
                  {searchQuery ? "Không tìm thấy" : "Chưa có tag"}
                </p>
              ) : (
                <div className="grid grid-cols-6 xl:grid-cols-8 gap-1">
                  {filteredTags.map((tag) => (
                    <label
                      key={tag.id}
                      className={clsx(
                        "flex items-center gap-2 px-2.5 py-1.5 cursor-pointer hover:opacity-90 transition-all rounded",
                        isTagAssigned(tag.id) && "ring-2 ring-white ring-offset-1",
                      )}
                      style={{ backgroundColor: tag.color }}
                    >
                      <input
                        type="checkbox"
                        checked={isTagAssigned(tag.id)}
                        onChange={() => toggleTag(tag)}
                        className="sr-only"
                      />
                      <div className="w-1.5 h-1.5 rounded-full flex-shrink-0 bg-white" 
                      />
                      <span className="text-xs font-medium text-white flex-1 line-clamp-1 text-left">{tag.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      }
    </div >
  )
}

