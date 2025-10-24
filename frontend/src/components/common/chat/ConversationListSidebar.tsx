"use client"

import { ConversationListItem } from "@/components/common/chat/ConversationListItem"
import ConversationSearch from "@/components/common/chat/ConversationSearch"
import ConversationTagsFilter from "@/components/common/conversation-tag/ConversationTagsFilter"
import { Channel } from "@/features/channel/types"
import { Tag } from "@/features/conversation-tags/types/tag.types"
import { FacebookConversation } from "@/features/facebook/types"
import { ChevronsUpDown, Clock, Phone, PhoneOff, Settings, User } from "lucide-react"
import { ReactNode, memo, useEffect, useRef, useState } from "react"

interface ConversationListSidebarProps {
  // Header props
  headerAvatar: ReactNode
  headerTitle: string
  headerSubtitle?: string
  dropdownContent: (open: boolean, onClose: () => void, triggerRef: React.RefObject<HTMLButtonElement | null>) => ReactNode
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
  // Filter callbacks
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

    listElement.addEventListener('scroll', handleScroll)
    return () => listElement.removeEventListener('scroll', handleScroll)
  }, [hasNextPage, isFetchingNextPage, onLoadMore])

  return (
    <div className="flex min-w-[400px] max-w-[400px]">
      <div className="p-2 flex flex-col gap-2 items-center justify-start bg-slate-50">
        {/* Nút lọc theo thời gian */}
        <button
          onClick={onFilterByTime ? () => onFilterByTime(null, null) : undefined}
          className="w-[36px] h-[36px] bg-white text-slate-700 border border-gray-200 rounded-df flex items-center justify-center hover:bg-gray-100 transition-colors"
          title="Lọc theo thời gian"
        >
          <Clock size={16} />
        </button>

        {/* Nút hội thoại có phone */}
        <button
          onClick={onFilterHasPhone}
          className="w-[36px] h-[36px] bg-white text-slate-700 border border-gray-200 rounded-df flex items-center justify-center hover:bg-gray-100 transition-colors"
          title="Cuộc hội thoại có số điện thoại"
        >
          <Phone size={16} />
        </button>

        {/* Nút không có phone */}
        <button
          onClick={onFilterNoPhone}
          className="w-[36px] h-[36px] bg-white text-slate-700 border border-gray-200 rounded-df flex items-center justify-center hover:bg-gray-100 transition-colors"
          title="Cuộc hội thoại không có số điện thoại"
        >
          <PhoneOff size={16} />
        </button>

        {/* Nút tin nhắn chưa đọc */}
        <button
          onClick={onFilterUnread}
          className="w-[36px] h-[36px] bg-white text-slate-700 border border-gray-200 rounded-df flex items-center justify-center hover:bg-gray-100 transition-colors"
          title="Tin nhắn chưa ai xem"
        >
          <User size={16} />
        </button>

        {/* Nút tin nhắn đã đọc */}
        <button
          onClick={onFilterReadByMe}
          className="w-[36px] h-[36px] bg-white text-slate-700 border border-gray-200 rounded-df flex items-center justify-center hover:bg-gray-100 transition-colors"
          title="Tin nhắn tôi đã xem"
        >
          <Settings size={16} />
        </button>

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
              <h4 className="font-bold text-[0.875rem] leading-none line-clamp-1">
                {headerTitle}
              </h4>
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
              <div className="py-3 text-center text-slate-500 text-sm">
                Đang tải thêm...
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
})
