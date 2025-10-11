"use client"

import { FacebookConversation } from "@/features/facebook/types"
import { ChevronsUpDown } from "lucide-react"
import { useEffect, useRef, useState, ReactNode, memo } from "react"
import { ConversationListItem } from "@/components/common/chat/ConversationListItem"
import ConversationSearch from "@/components/common/chat/ConversationSearch"

interface ConversationListSidebarProps {
  // Header props
  headerAvatar: ReactNode
  headerTitle: string
  headerSubtitle?: string
  dropdownContent: ReactNode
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
}: ConversationListSidebarProps) {
  const [openDropdown, setOpenDropdown] = useState(false)
  const listRef = useRef<HTMLDivElement | null>(null)

  // Infinite scroll logic
  useEffect(() => {
    const el = listRef.current
    if (!el || !onLoadMore) return

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = el
      if (scrollTop + clientHeight >= scrollHeight - 200) {
        if (hasNextPage && !isFetchingNextPage) {
          onLoadMore()
        }
      }
    }

    el.addEventListener("scroll", handleScroll)
    return () => el.removeEventListener("scroll", handleScroll)
  }, [hasNextPage, isFetchingNextPage, onLoadMore])

  return (
    <div className="h-screen-minus-header border-r border-line flex flex-col bg-white relative">
      {/* Header */}
      <div className="h-[85px] max-h-[85px] relative p-3 border-b border-line">
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setOpenDropdown((prev) => !prev)}
          className="outline-none w-full p-2 border border-line bg-white rounded-df flex items-center gap-2.5 transition hover:bg-gray-50 relative"
        >
          {headerAvatar}
          <div className="text-left flex-1 overflow-hidden">
            <h4 className="font-bold text-[0.9rem] leading-none mb-1.5 mt-1 line-clamp-1">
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
            <ChevronsUpDown size={19} />
          </span>
        </button>

        {/* Dropdown - render từ parent */}
        {openDropdown && dropdownContent}
      </div>

      {/* Search */}
      <div className="p-3 border-b border-line">
        <ConversationSearch
          value={searchValue}
          onChange={onSearchChange}
          placeholder="Tìm kiếm cuộc hội thoại..."
        />
      </div>

      {/* Conversation List */}
      <div
        ref={listRef}
        className="custom-scrollbar flex-1 overflow-y-scroll overflow-x-visible"
      >
        <div className="border-r border-line min-h-max h-full">
          {conversations.map((conv) => (
            <ConversationListItem
              key={conv.id}
              conversation={conv}
              isSelected={conv.id === selectedId}
              onSelect={onSelect}
            />
          ))}

          {isFetchingNextPage && (
            <div className="py-3 text-center text-slate-500 text-sm">Đang tải thêm...</div>
          )}
        </div>
      </div>
    </div>
  )
})
