"use client"

import { FacebookConversation } from "@/features/facebook/types"
import { Tag } from "@/features/conversation-tags/types/tag.types"
import { Channel } from "@/features/channel/types"
import { ChevronsUpDown } from "lucide-react"
import { useEffect, useRef, useState, ReactNode, memo } from "react"
import { useVirtualizer } from "@tanstack/react-virtual"
import { ConversationListItem } from "@/components/common/chat/ConversationListItem"
import ConversationSearch from "@/components/common/chat/ConversationSearch"
import ConversationTagsFilter from "@/components/common/chat/ConversationTagsFilter"

interface ConversationListSidebarProps {
  // Header props
  headerAvatar: ReactNode
  headerTitle: string
  headerSubtitle?: string
  dropdownContent: (open: boolean, onClose: () => void, triggerRef: React.RefObject<HTMLButtonElement | null>) => ReactNode
  // List props
  conversations: FacebookConversation[]
  selectedId?: number
  onSelect: (id: number) => void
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
}: ConversationListSidebarProps) {
  const [openDropdown, setOpenDropdown] = useState(false)
  const listRef = useRef<HTMLDivElement | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  // Virtual scrolling with TanStack Virtual
  const virtualizer = useVirtualizer({
    count: conversations.length,
    getScrollElement: () => listRef.current,
    estimateSize: () => 95, // Estimated height per conversation item
    overscan: 5, // Render 5 extra items above/below viewport
  })

  // Infinite scroll logic - trigger when scrolling near bottom
  const virtualItems = virtualizer.getVirtualItems()
  
  useEffect(() => {
    if (!virtualItems.length || !onLoadMore) return

    const lastItem = virtualItems[virtualItems.length - 1]
    if (lastItem && lastItem.index >= conversations.length - 10) {
      if (hasNextPage && !isFetchingNextPage) {
        onLoadMore()
      }
    }
  }, [
    virtualItems,
    conversations.length,
    hasNextPage,
    isFetchingNextPage,
    onLoadMore,
  ])

  return (
    <div className="h-screen-minus-header border-r border-line flex flex-col bg-white relative">
      {/* Header */}
      <div className="relative p-3 border-b border-line">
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
      <div className="p-3 border-b border-line">
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <ConversationSearch
              value={searchValue}
              onChange={onSearchChange}
              placeholder="Tìm kiếm cuộc hội thoại..."
            />
          </div>
          <ConversationTagsFilter
            allTags={allTags}
            selectedTagIds={selectedTagIds}
            onTagsChange={onTagsChange}
          />
        </div>
      </div>

      {/* Conversation List - Virtual Scrolling */}
      <div
        ref={listRef}
        className="custom-scrollbar flex-1 overflow-y-auto overflow-x-visible"
      >
        <div
          className="border-r border-line relative"
          style={{ height: `${virtualizer.getTotalSize()}px` }}
        >
          {virtualItems.map((virtualItem) => {
            const conv = conversations[virtualItem.index]
            if (!conv) return null

            // Get accessToken from channel's accountChannels
            const channel = conv.channelId ? channelMetadata?.[conv.channelId] : undefined
            const accessToken = channel?.accountChannels?.[0]?.accessToken

            return (
              <div
                key={virtualItem.key}
                data-index={virtualItem.index}
                ref={virtualizer.measureElement}
                className="absolute top-0 left-0 w-full"
                style={{
                  transform: `translateY(${virtualItem.start}px)`,
                }}
              >
                <ConversationListItem
                  conversation={conv}
                  isSelected={conv.id === selectedId}
                  onSelect={onSelect}
                  accessToken={accessToken}
                />
              </div>
            )
          })}

          {isFetchingNextPage && (
            <div
              className="absolute left-0 w-full py-3 text-center text-slate-500 text-sm"
              style={{
                top: `${virtualizer.getTotalSize()}px`,
              }}
            >
              Đang tải thêm...
            </div>
          )}
        </div>
      </div>
    </div>
  )
})
