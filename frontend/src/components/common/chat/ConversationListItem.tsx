"use client"

import { FacebookConversation } from "@/features/facebook/types"
import { formatMessageTime } from "@/lib/server"
import clsx from "clsx"
import Image from "next/image"
import { memo, useState, useRef, useEffect } from "react"
import { createPortal } from "react-dom"
import { useFacebookProfilePicture } from "@/hooks/queries/useFacebookProfilePicture"

interface ConversationListItemProps {
  conversation: FacebookConversation
  isSelected: boolean
  onSelect: (id: number) => void
  accessToken?: string // Optional access token for fetching profile picture
}

// Memo để tránh rerender không cần thiết
export const ConversationListItem = memo(function ConversationListItem({
  conversation,
  isSelected,
  onSelect,
  accessToken,
}: ConversationListItemProps) {
  const hasUnread = conversation.unreadCount > 0
  const [showTagsTooltip, setShowTagsTooltip] = useState(false)
  const [tooltipPosition, setTooltipPosition] = useState({ top: 0, left: 0 })
  const buttonRef = useRef<HTMLDivElement>(null)

  // Fetch profile picture from Facebook
  const { data: profilePicUrl, isLoading, isError } = useFacebookProfilePicture(
    conversation.psid,
    accessToken,
  )

  // Fallback logic:
  // - Loading or Error → Use placeholder
  // - Success with URL → Use real avatar
  const avatarSrc =
    !isLoading && !isError && profilePicUrl
      ? profilePicUrl
      : "/images/avatar-placeholder.png"

  useEffect(() => {
    if (showTagsTooltip && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect()
      setTooltipPosition({
        top: rect.bottom + 4,
        left: rect.left + rect.width / 2,
      })
    }
  }, [showTagsTooltip])

  return (
    <div
      onClick={() => !isSelected && onSelect(conversation.id)}
      className={clsx(
        "p-3 px-2 cursor-pointer hover:bg-gray-50 border-b border-line flex items-start gap-2.5 transition-colors",
        isSelected && "bg-blue-100",
        hasUnread && !isSelected && "bg-blue-50/50",
      )}
    >
      <div className="relative">
        <Image
          src={avatarSrc}
          alt={conversation.userName || "User"}
          width={40}
          height={40}
          className={clsx(
            "max-h-[40px] rounded-full border border-line object-cover",
            isLoading && "opacity-60 animate-pulse",
          )}
          onError={(e) => {
            // Fallback to placeholder on error
            const img = e.target as HTMLImageElement
            img.src = "/images/avatar-placeholder.png"
          }}
        />
        {hasUnread && (
          <div className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-blue-700 text-white rounded-full border-2 border-white flex items-center justify-center text-[0.65rem] font-bold">
            {conversation.unreadCount}
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-3 pb-0.5">
          <div className={clsx("line-clamp-1", hasUnread ? "font-bold" : "font-medium")}>
            {conversation.userName || "Người dùng ẩn danh"}
          </div>
          {conversation.lastMessageAt && (
            <div className={clsx(
              "text-[0.7rem] leading-none font-medium flex-shrink-0 select-none",
              hasUnread ? "text-blue-600" : "text-slate-500"
            )}>
              {formatMessageTime(conversation.lastMessageAt)}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between w-full gap-3 mt-1">
          <div className={clsx(
            "flex-1 text-[0.725rem] leading-none line-clamp-1 select-none",
            hasUnread ? "font-semibold text-slate-700" : "font-medium text-slate-500"
          )}>
            {conversation.snippet || "..."}
          </div>
        </div>

        {/* Tags */}
        {conversation.tags && conversation.tags.length > 0 && (
          <div className="flex gap-1.5 mt-2.5">
            {conversation.tags.slice(0, 2).map((tag) => (
              <div
                key={tag.id}
                className="text-nowrap max-w-[100px] px-2 py-1 text-[0.65rem] truncate font-medium text-white leading-none rounded-df"
                style={{ backgroundColor: tag.color }}
              >
                {tag.name}
              </div>
            ))}
            {conversation.tags.length > 2 && (
              <>
                <div
                  ref={buttonRef}
                  onMouseEnter={() => setShowTagsTooltip(true)}
                  onMouseLeave={() => setShowTagsTooltip(false)}
                  className="px-2 py-1 text-[0.65rem] font-medium bg-slate-400 text-white leading-none rounded-full cursor-default"
                >
                  +{conversation.tags.length - 2}
                </div>

                {showTagsTooltip && typeof window !== "undefined" && createPortal(
                  <div
                    className="fixed z-[9999] pointer-events-none"
                    style={{
                      top: `${tooltipPosition.top}px`,
                      left: `${tooltipPosition.left}px`,
                      transform: 'translateX(-50%)',
                    }}
                  >
                    <div className="bg-white border border-line text-white text-[0.7rem] px-3 py-2 rounded-df shadow-xl max-w-[240px]">
                      <div className="flex flex-wrap gap-1.5">
                        {conversation.tags.slice(2).map((tag) => (
                          <span
                            key={tag.id}
                            className="px-2 py-0.5 rounded-df text-[0.65rem] font-medium text-white"
                            style={{ backgroundColor: tag.color }}
                          >
                            {tag.name}
                          </span>
                        ))}
                      </div>
                    </div>
                    {/* Arrow */}
                    <div className="absolute left-1/2 -translate-x-1/2 -top-1 w-2 h-2 bg-white rotate-45"></div>
                  </div>,
                  document.body
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
})
