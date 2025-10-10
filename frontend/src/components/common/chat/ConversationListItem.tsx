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
  const hasUnread = conversation.unreadCount > 0

  return (
    <div
      onClick={() => !isSelected && onSelect(conversation.id)}
      className={clsx(
        "p-3 px-2 cursor-pointer hover:bg-gray-50 border-b border-line flex items-center gap-2.5 transition-colors",
        isSelected && "bg-slate-100",
        hasUnread && !isSelected && "bg-blue-50/50",
      )}
    >
      <div className="relative">
        <Image
          src="/images/avatar-placeholder.png"
          alt={conversation.userName || "User"}
          width={40}
          height={40}
          className="max-h-[40px] rounded-full border border-line"
        />
        {hasUnread && (
          <div className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-blue-700 rounded-full border-2 border-white" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className={clsx("pb-0.5 line-clamp-1", hasUnread ? "font-bold" : "font-medium")}>
          {conversation.userName || "Người dùng ẩn danh"}
        </div>
        <div className="flex items-center justify-between w-full gap-3 mt-0.5">
          <div className={clsx(
            "flex-1 text-[0.725rem] leading-none line-clamp-1 select-none",
            hasUnread ? "font-semibold text-slate-700" : "font-medium text-slate-500"
          )}>
            {conversation.snippet || "..."}
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {conversation.lastMessageAt && (
              <div className={clsx(
                "text-[0.7rem] leading-none font-medium line-clamp-1 select-none",
                hasUnread ? "text-blue-600" : "text-slate-500"
              )}>
                {formatMessageTime(conversation.lastMessageAt)}
              </div>
            )}
            {hasUnread && (
              <div className="min-w-[18px] h-[18px] px-1.5 bg-blue-700 text-white rounded-full flex items-center justify-center text-[0.65rem] font-bold">
                {conversation.unreadCount}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
})
