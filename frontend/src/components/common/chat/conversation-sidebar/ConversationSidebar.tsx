"use client"

import { ConversationList } from "@/components/common/chat/conversation-sidebar/ConversationList"
import ConversationSearch from "@/components/common/chat/conversation-sidebar/ConversationSearch"
import ConversationTagsFilter from "@/components/common/chat/conversation-tag/ConversationTagsFilter"
import ConversationTimeFilter from "@/components/common/chat/conversation-time-filter/ConversationTimeFilter"
import { Channel } from "@/features/channel/types"
import { ReactNode, memo, useCallback, useRef, useState } from "react"
import { GoUnread } from "react-icons/go"
import { LuChevronsUpDown, LuPhone, LuPhoneMissed, LuView } from "react-icons/lu"
import { useConversationsContext } from "@/context/ConversationsContext"

interface ConversationListSidebarProps {
  // Header props
  headerAvatar: ReactNode
  headerTitle: string
  headerSubtitle?: string
  dropdownContent: (
    open: boolean,
    onClose: () => void,
    triggerRef: React.RefObject<HTMLButtonElement | null>,
  ) => ReactNode
  // Selection callback
  onSelect: (id: number, metadata: any) => void
  // Channel metadata for accessing tokens per conversation
  channelMetadata?: Record<number, Channel>
}

export const ConversationSidebar = memo(function ConversationSidebar({
  headerAvatar,
  headerTitle,
  headerSubtitle,
  dropdownContent,
  onSelect,
  channelMetadata,
}: ConversationListSidebarProps) {
  const {
    allTags,
    filters,
    updateFilters,
  } = useConversationsContext()

  const [openDropdown, setOpenDropdown] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)

  const handleSearchChange = useCallback((value: string) => {
    updateFilters({ search: value })
  }, [updateFilters])

  const handleSearch = useCallback((value: string) => {
    updateFilters({ search: value })
  }, [updateFilters])

  const handleTagsChange = useCallback((tagIds: string[]) => {
    updateFilters({ tagIds })
  }, [updateFilters])

  const handleTimeRangeChange = useCallback((preset: any, from: Date | null, to: Date | null) => {
    updateFilters({ timePreset: preset, fromDate: from, toDate: to })
  }, [updateFilters])

  const handleFilterUnread = useCallback(() => {
    updateFilters({ unread: filters.unread ? undefined : true })
  }, [filters.unread, updateFilters])

  const handleFilterHasPhone = useCallback(() => {
    updateFilters({ hasPhone: filters.hasPhone === true ? undefined : true })
  }, [filters.hasPhone, updateFilters])

  const handleFilterNoPhone = useCallback(() => {
    updateFilters({ hasPhone: filters.hasPhone === false ? undefined : false })
  }, [filters.hasPhone, updateFilters])

  const handleFilterReadByMe = useCallback(() => {
    updateFilters({ readByMe: filters.readByMe ? undefined : true })
  }, [filters.readByMe, updateFilters])

  return (
    <div className="flex min-w-[400px] max-w-[400px]">
      <div className="p-2 flex flex-col gap-2 items-center justify-start bg-white">
        {/* Nút tin nhắn chưa đọc */}
        <div className="relative group">
          <button
            onClick={handleFilterUnread}
            className={`w-[38px] h-[38px] border border-gray-50 rounded-md bg-slate-50 flex items-center justify-center transition-colors ${filters.unread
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
            className={`w-[38px] h-[38px] border border-gray-50 rounded-md bg-slate-50 flex items-center justify-center transition-colors ${filters.hasPhone === true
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
            className={`w-[38px] h-[38px] border border-gray-50 rounded-md bg-slate-50 flex items-center justify-center transition-colors ${filters.hasPhone === false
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
            className={`w-[38px] h-[38px] border border-gray-50 rounded-md bg-slate-50 flex items-center justify-center transition-colors ${filters.readByMe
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
      <div className="h-screen-minus-header flex-1 border-r border-l border-line flex flex-col bg-white relative">
        {/* Header */}
        <div className="relative p-2 border-b border-line w-full">
          <button
            ref={buttonRef}
            type="button"
            tabIndex={-1}
            onClick={() => setOpenDropdown((prev) => !prev)}
            className="bg-slate-50 outline-none w-full p-1 border border-line rounded-df flex items-center gap-2.5 transition hover:bg-gray-50 relative"
          >
            {headerAvatar}
            <div className="text-left flex-1 overflow-hidden">
              <h4 className="font-bold text-[0.875rem] line-clamp-1">{headerTitle}</h4>
              {headerSubtitle && (
                <p className="font-medium text-[0.775rem] line-clamp-1 text-slate-700">
                  {headerSubtitle}
                </p>
              )}
            </div>
            <span
              className={`text-gray-400 text-sm transition-transform ${openDropdown ? "rotate-180" : "rotate-0"}`}
            >
              <LuChevronsUpDown size={18} />
            </span>
          </button>

          {/* Dropdown - render từ parent */}
          {dropdownContent(openDropdown, () => setOpenDropdown(false), buttonRef)}
        </div>

        {/* Search & Tags Filter */}
        <div className="p-2 border-b border-line w-full">
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <ConversationSearch
                value={filters.search || ""}
                onChange={handleSearchChange}
                onSearch={handleSearch}
                placeholder="Tìm kiếm cuộc hội thoại..."
              />
            </div>
          </div>
        </div>

        {/* Conversation List */}
        <ConversationList
          onSelect={onSelect}
          channelMetadata={channelMetadata}
        />
      </div>
    </div>
  )
})
