"use client"

import { Tag as TagIcon, Plus, Settings, Search } from "lucide-react"
import { Tag } from "@/features/conversation-tags"
import clsx from "clsx"
import { useState } from "react"

interface ConversationTagsSelectorProps {
  allTags: Tag[]
  assignedTags: Tag[]
  onAssignTag: (tagId: number) => void
  onUnassignTag: (tagId: number) => void
  onOpenManagement: () => void
}

export default function ConversationTagsSelector({
  allTags,
  assignedTags,
  onAssignTag,
  onUnassignTag,
  onOpenManagement,
}: ConversationTagsSelectorProps) {
  const [searchQuery, setSearchQuery] = useState("")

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
    <div className="p-3 border-b border-line">
      <div className="flex items-center justify-between mb-3 gap-10">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm thẻ hội thoại"
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        <div className="flex gap-1">
          <button
            onClick={onOpenManagement}
            className="p-1 hover:bg-slate-100 rounded transition-colors"
            title="Quản lý tags"
          >
            <Settings className="w-4 h-4 text-slate-600" />
          </button>
        </div>
      </div>

      <div className="w-full">
        {/* Tags list */}
        <div className="max-h-[250px] overflow-y-auto custom-scrollbar">
          {filteredTags.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-3">
              {searchQuery ? "Không tìm thấy" : "Chưa có tag"}
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-1">
              {filteredTags.map((tag) => (
                <label
                  key={tag.id}
                  className={clsx(
                    "flex items-center gap-2.5 px-3 py-2 cursor-pointer hover:bg-slate-50 transition-colors",
                    isTagAssigned(tag.id) && "bg-green-50"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={isTagAssigned(tag.id)}
                    onChange={() => toggleTag(tag)}
                    className="w-3.5 h-3.5 accent-primary cursor-pointer flex-shrink-0"
                  />
                  <div
                    className="w-3.5 h-3.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: tag.color }}
                  />
                  <span className="text-xs font-medium text-slate-800 flex-1 line-clamp-1">{tag.name}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

