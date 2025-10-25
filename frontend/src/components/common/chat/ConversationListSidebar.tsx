"use client"

import { ConversationListItem } from "@/components/common/chat/ConversationListItem"
import ConversationSearch from "@/components/common/chat/ConversationSearch"
import ConversationTagsFilter from "@/components/common/conversation-tag/ConversationTagsFilter"
import { Channel } from "@/features/channel/types"
import { Tag } from "@/features/conversation-tags/types/tag.types"
import { FacebookConversation } from "@/features/facebook/types"
import { ReactNode, memo, useEffect, useRef, useState } from "react"
import { FiPhone, FiPhoneMissed } from "react-icons/fi"
import { GoUnread } from "react-icons/go"
import {
  LuChevronsUpDown as ChevronsUpDown,
  LuClock as Clock,
  LuSettings as Settings,
} from "react-icons/lu"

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
  // List props
  conversations: FacebookConversation[]
  selectedId?: number
  onSelect: (id: number, metadata: any) => void
  // Infinite scroll props
  isFetchingNextPage?: boolean
  hasNextPage?: boolean
  onLoadMore?: () => void
  // Search props
  searchValue: string
  onSearchChange: (value: string) => void
  // Tags filter props
  allTags: Tag[]
  selectedTagIds: number[]
  onTagsChange: (tagIds: number[]) => void
  // Channel metadata for accessing tokens per conversation
  channelMetadata?: Record<number, Channel>
  // Filter states & callbacks
  isFilterUnread?: boolean
  filterHasPhone?: boolean
  isFilterReadByMe?: boolean
  onFilterUnread?: () => void
  onFilterReadByMe?: () => void
  onFilterByTime?: (from: Date | null, to: Date | null) => void
  onFilterHasPhone?: () => void
  onFilterNoPhone?: () => void
}

// Universal sidebar component - dùng cho cả single chat và multi-chat
export const ConversationListSidebar = memo(function ConversationListSidebar({
  headerAvatar,
  headerTitle,
  headerSubtitle,
  dropdownContent,
  conversations,
  selectedId,
  onSelect,
  isFetchingNextPage,
  hasNextPage,
  onLoadMore,
  searchValue,
  onSearchChange,
  allTags,
  selectedTagIds,
  onTagsChange,
  channelMetadata,
  isFilterUnread,
  filterHasPhone,
  isFilterReadByMe,
  onFilterUnread,
  onFilterReadByMe,
  onFilterByTime,
  onFilterHasPhone,
  onFilterNoPhone,
}: ConversationListSidebarProps) {
  const [openDropdown, setOpenDropdown] = useState(false)
  const listRef = useRef<HTMLDivElement | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  // Infinite scroll logic - trigger when scrolling near bottom
  useEffect(() => {
    const listElement = listRef.current
    if (!listElement || !onLoadMore) return

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = listElement
      // Trigger load more when scrolled to 80% of the list
      if (scrollTop + clientHeight >= scrollHeight * 0.8) {
        if (hasNextPage && !isFetchingNextPage) {
          onLoadMore()
        }
      }
    }

    listElement.addEventListener("scroll", handleScroll)
    return () => listElement.removeEventListener("scroll", handleScroll)
  }, [hasNextPage, isFetchingNextPage, onLoadMore])

  return (
    <div className="flex min-w-[400px] max-w-[400px]">
      <div className="p-2 flex flex-col gap-2 items-center justify-start bg-white">
        {/* Nút tin nhắn chưa đọc */}
        <div className="relative group">
          <button
            onClick={onFilterUnread}
            className={`w-[36px] h-[36px] rounded-df border flex items-center justify-center transition-colors ${
              isFilterUnread
                ? "bg-blue-100 text-blue-900 hover:bg-blue-200"
                : "bg-transparent text-slate-900 border-gray-200 hover:bg-blue-100"
            }`}
          >
            <GoUnread className="w-[18px] h-[18px]" />
          </button>
          <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-gray-900 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
            {isFilterUnread ? "Hiển thị tất cả" : "Chỉ hiện chưa đọc"}
          </div>
        </div>

        {/* Nút hội thoại có phone */}
        <div className="relative group">
          <button
            onClick={onFilterHasPhone}
            className={`w-[36px] h-[36px] rounded-df border flex items-center justify-center transition-colors ${
              filterHasPhone === true
                ? "bg-blue-100 text-blue-900 hover:bg-blue-200"
                : "bg-transparent text-slate-900 border-gray-200 hover:bg-blue-100"
            }`}
          >
            <FiPhone className="w-[18px] h-[18px]" />
          </button>
          <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-gray-900 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
            {filterHasPhone === true ? "Hiển thị tất cả" : "Chỉ có số điện thoại"}
          </div>
        </div>

        {/* Nút không có phone */}
        <div className="relative group">
          <button
            onClick={onFilterNoPhone}
            className={`w-[36px] h-[36px] rounded-df border flex items-center justify-center transition-colors ${
              filterHasPhone === false
                ? "bg-blue-100 text-blue-900 hover:bg-blue-200"
                : "bg-transparent text-slate-900 border-gray-200 hover:bg-blue-100"
            }`}
          >
            <FiPhoneMissed className="w-[18px] h-[18px]" />
          </button>
          <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-gray-900 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
            {filterHasPhone === false ? "Hiển thị tất cả" : "Không có số điện thoại"}
          </div>
        </div>

        {/* Nút tin nhắn tôi đã xem */}
        <div className="relative group">
          <button
            onClick={onFilterReadByMe}
            className={`w-[36px] h-[36px] rounded-df border flex items-center justify-center transition-colors ${
              isFilterReadByMe
                ? "bg-blue-100 text-blue-900 hover:bg-blue-200"
                : "bg-transparent text-slate-900 border-gray-200 hover:bg-blue-100"
            }`}
          >
            <Settings size={16} />
          </button>
          <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-gray-900 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
            {isFilterReadByMe ? "Hiển thị tất cả" : "Tin nhắn tôi đã xem"}
          </div>
        </div>

        {/* Nút lọc theo thời gian */}
        <div className="relative group">
          <button
            onClick={onFilterByTime ? () => onFilterByTime(null, null) : undefined}
            className="w-[36px] h-[36px] bg-white text-slate-700 border border-gray-200 rounded-df flex items-center justify-center hover:bg-gray-100 transition-colors"
          >
            <Clock size={16} />
          </button>
          <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-gray-900 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
            Lọc theo thời gian
          </div>
        </div>

        {/* Bộ lọc theo tag */}
        <ConversationTagsFilter
          allTags={allTags}
          selectedTagIds={selectedTagIds}
          onTagsChange={onTagsChange}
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
              <h4 className="font-bold text-[0.875rem] leading-none line-clamp-1">{headerTitle}</h4>
              {headerSubtitle && (
                <p className="font-medium text-[0.775rem] line-clamp-1 text-slate-700">
                  {headerSubtitle}
                </p>
              )}
            </div>
            <span
              className={`text-gray-400 text-sm transition-transform ${openDropdown ? "rotate-180" : "rotate-0"}`}
            >
              <ChevronsUpDown size={18} />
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
                value={searchValue}
                onChange={onSearchChange}
                placeholder="Tìm kiếm cuộc hội thoại..."
              />
            </div>
          </div>
        </div>

        {/* Conversation List */}
        <div
          ref={listRef}
          className="custom-scrollbar flex-1 overflow-y-auto overflow-x-visible w-full"
        >
          <div className="border-r border-line">
            {conversations.map((conv) => {
              // Get accessToken from channel's accountChannels
              const channel = conv.channelId ? channelMetadata?.[conv.channelId] : undefined
              const accessToken = channel?.accountChannels?.[0]?.accessToken

              return (
                <ConversationListItem
                  key={conv.id}
                  conversation={conv}
                  isSelected={conv.id === selectedId}
                  onSelect={onSelect}
                  accessToken={accessToken}
                />
              )
            })}

            {isFetchingNextPage && (
              <div className="py-3 text-center text-slate-500 text-sm">Đang tải thêm...</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
})
