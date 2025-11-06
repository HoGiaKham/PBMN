"use client"

import { ConversationList } from "@/components/common/chat/conversation-sidebar/ConversationList"
import ConversationSearch from "@/components/common/chat/conversation-sidebar/ConversationSearch"
import ChatSidebarFilters from "@/components/common/chat/shared/ChatSidebarFilters"
import { Channel } from "@/features/channel/types"
import { ReactNode, memo, useCallback, useRef, useState } from "react"
import { LuChevronsUpDown } from "react-icons/lu"
import { useConversationsContext } from "@/context/ConversationsContext"

interface ConversationSidebarProps {
  // Header props
  headerAvatar: ReactNode
  headerTitle: string
  headerSubtitle?: string
  dropdownContent: (
    open: boolean,
    onClose: () => void,
    triggerRef: React.RefObject<HTMLButtonElement | null>,
  ) => ReactNode

  // Channel metadata for accessing tokens per conversation
  channelMetadata?: Record<number, Channel>
}

export const ConversationSidebar = memo(function ConversationSidebar({
  headerAvatar,
  headerTitle,
  headerSubtitle,
  dropdownContent,
  channelMetadata,
}: ConversationSidebarProps) {
  const { filters, updateFilters } = useConversationsContext()

  const [openDropdown, setOpenDropdown] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)

  const handleSearchChange = useCallback(
    (value: string) => {
      updateFilters({ search: value })
    },
    [updateFilters],
  )

  const handleSearch = useCallback(
    (value: string) => {
      updateFilters({ search: value })
    },
    [updateFilters],
  )

  return (
    <div className="flex min-w-[400px] max-w-[400px]">
      <ChatSidebarFilters />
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
        <ConversationList channelMetadata={channelMetadata} />
      </div>
    </div>
  )
})
