"use client"

import { FacebookConversation } from "@/features/facebook/types"
import { formatMessageTime } from "@/lib/server"
import clsx from "clsx"
import Image from "next/image"
import { memo } from "react"

interface ConversationListItemProps {
  conversation: FacebookConversation
  isSelected: boolean
  onSelect: (id: number) => void
}

// Memo để tránh rerender không cần thiết
export const ConversationListItem = memo(function ConversationListItem({
  conversation,
  isSelected,
  onSelect,
}: ConversationListItemProps) {
  return (
    <div
      onClick={() => !isSelected && onSelect(conversation.id)}
      className={clsx(
        "p-3 px-2 cursor-pointer hover:bg-gray-50 border-b border-line flex items-center gap-2.5 transition-colors",
        isSelected && "bg-slate-100 font-semibold",
      )}
    >
      <Image
        src="/images/avatar-placeholder.png"
        alt={conversation.userName || "User"}
        width={40}
        height={40}
        className="max-h-[40px] rounded-full border border-line"
      />
      <div className="flex-1 min-w-0">
        <div className="font-medium pb-0.5 line-clamp-1">
          {conversation.userName || "Người dùng ẩn danh"}
        </div>
        <div className="flex items-center justify-between w-full gap-3 mt-0.5">
          <div className="flex-1 text-[0.725rem] leading-none font-medium text-slate-500 line-clamp-1">
            {conversation.snippet || "..."}
          </div>
          {conversation.lastMessageAt && (
            <div className="text-[0.7rem] leading-none font-medium text-slate-500 line-clamp-1 flex-shrink-0">
              {formatMessageTime(conversation.lastMessageAt)}
            </div>
          )}
          {conversation.unreadCount > 0 && (
            <div className="text-[0.7rem] leading-none font-medium text-slate-500 line-clamp-1 flex-shrink-0">
              {conversation.unreadCount}
            </div>
          )}
        </div>
      </div>
    </div>
  )
})
