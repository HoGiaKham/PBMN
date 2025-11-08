"use client"

import { ConversationsContextValue } from "@/context/ConversationsContext"
import ConversationTimeFilter from "@/components/common/chat/conversation-time-filter/ConversationTimeFilter"
import ConversationTagsFilter from "@/components/common/chat/conversation-tag/ConversationTagsFilter"
import { useCallback, useContext } from "react"
import { GoUnread } from "react-icons/go"
import { LuPhone, LuPhoneMissed, LuView } from "react-icons/lu"
import { ConversationsContext } from "@/context/ConversationsContext"
import { useConversationsContext } from "@/context/ConversationsContext"

interface ChatSidebarFiltersProps {
  context?: ConversationsContextValue | null
}

function ChatSidebarFiltersContent({ context }: ChatSidebarFiltersProps) {
  // Gọi tất cả hooks trước (React hooks rules - hooks must be called unconditionally)
  // Vì component này nằm trong ConversationsProvider tree, nên có thể sử dụng hook
  const hookContext = useConversationsContext()
  // Ưu tiên context từ props, nếu không thì dùng từ hook
  const contextData = context || hookContext
  const { allTags = [], filters = {} as any, updateFilters = () => {} } = contextData

  const handleFilterUnread = useCallback(() => {
    if (!contextData) return
    updateFilters({ unread: filters.unread ? undefined : true })
  }, [contextData, filters?.unread, updateFilters])

  const handleFilterHasPhone = useCallback(() => {
    if (!contextData) return
    updateFilters({ hasPhone: filters.hasPhone === true ? undefined : true })
  }, [contextData, filters?.hasPhone, updateFilters])

  const handleFilterNoPhone = useCallback(() => {
    if (!contextData) return
    updateFilters({ hasPhone: filters.hasPhone === false ? undefined : false })
  }, [contextData, filters?.hasPhone, updateFilters])

  const handleFilterReadByMe = useCallback(() => {
    if (!contextData) return
    updateFilters({ readByMe: filters.readByMe ? undefined : true })
  }, [contextData, filters?.readByMe, updateFilters])

  const handleTimeRangeChange = useCallback(
    (preset: any, from: Date | null, to: Date | null) => {
      if (!contextData) return
      updateFilters({ timePreset: preset, fromDate: from, toDate: to })
    },
    [contextData, updateFilters],
  )

  const handleTagsChange = useCallback(
    (tagIds: string[]) => {
      if (!contextData) return
      updateFilters({ tagIds })
    },
    [contextData, updateFilters],
  )

  // Early return sau khi đã gọi tất cả hooks
  if (!contextData) {
    return null
  }

  return (
    <div className="p-content border-r border-line flex flex-col gap-2 items-center justify-start bg-white">
      {/* Nút tin nhắn chưa đọc */}
      <div className="relative group">
        <button
          onClick={handleFilterUnread}
          className={`w-[38px] h-[38px] border border-gray-50 rounded-md bg-slate-50 flex items-center justify-center transition-colors ${
            filters.unread
              ? "bg-blue-100 text-blue-900 hover:bg-blue-200"
              : "bg-slate-50 text-slate-900 border-gray-200 hover:bg-blue-100"
          }`}
        >
          <GoUnread className="w-[18px] h-[18px]" />
        </button>
        <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-gray-900 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
          {filters.unread ? "Hiển thị tất cả" : "Chỉ hiện chưa đọc"}
        </div>
      </div>

      {/* Nút hội thoại có phone */}
      <div className="relative group">
        <button
          onClick={handleFilterHasPhone}
          className={`w-[38px] h-[38px] border border-gray-50 rounded-md bg-slate-50 flex items-center justify-center transition-colors ${
            filters.hasPhone === true
              ? "bg-blue-100 text-blue-900 hover:bg-blue-200"
              : "bg-slate-50 text-slate-900 border-gray-200 hover:bg-blue-100"
          }`}
        >
          <LuPhone className="w-[18px] h-[18px]" />
        </button>
        <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-gray-900 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
          {filters.hasPhone === true ? "Hiển thị tất cả" : "Chỉ có số điện thoại"}
        </div>
      </div>

      {/* Nút không có phone */}
      <div className="relative group">
        <button
          onClick={handleFilterNoPhone}
          className={`w-[38px] h-[38px] border border-gray-50 rounded-md bg-slate-50 flex items-center justify-center transition-colors ${
            filters.hasPhone === false
              ? "bg-blue-100 text-blue-900 hover:bg-blue-200"
              : "bg-slate-50 text-slate-900 border-gray-200 hover:bg-blue-100"
          }`}
        >
          <LuPhoneMissed className="w-[17px] h-[17px]" />
        </button>
        <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-gray-900 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
          {filters.hasPhone === false ? "Hiển thị tất cả" : "Không có số điện thoại"}
        </div>
      </div>

      {/* Nút tin nhắn tôi đã xem */}
      <div className="relative group">
        <button
          onClick={handleFilterReadByMe}
          className={`w-[38px] h-[38px] border border-gray-50 rounded-md bg-slate-50 flex items-center justify-center transition-colors ${
            filters.readByMe
              ? "bg-blue-100 text-blue-900 hover:bg-blue-200"
              : "bg-slate-50 text-slate-900 border-gray-200 hover:bg-blue-100"
          }`}
        >
          <LuView size={16} />
        </button>
        <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-gray-900 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
          {filters.readByMe ? "Hiển thị tất cả" : "Tin nhắn tôi đã xem"}
        </div>
      </div>

      {/* Bộ lọc theo thời gian */}
      <ConversationTimeFilter
        selectedPreset={filters.timePreset || null}
        selectedFromDate={filters.fromDate || null}
        selectedToDate={filters.toDate || null}
        onTimeRangeChange={handleTimeRangeChange}
      />

      {/* Bộ lọc theo tag */}
      <ConversationTagsFilter
        allTags={allTags}
        selectedTagIds={filters.tagIds || []}
        onTagsChange={handleTagsChange}
      />
    </div>
  )
}

// Wrapper component để kiểm tra context tồn tại
export default function ChatSidebarFilters({ context }: ChatSidebarFiltersProps = {}) {
  // Luôn gọi useContext để hooks được gọi cùng thứ tự mỗi lần render
  const contextValue = useContext(ConversationsContext)

  // Ưu tiên context được truyền vào qua props, nếu không thì dùng context từ React Context
  const finalContext = context || contextValue

  // Nếu không có context (chưa vào trang có ConversationsProvider), không render gì
  if (!finalContext) {
    return null
  }

  return <ChatSidebarFiltersContent context={finalContext} />
}
