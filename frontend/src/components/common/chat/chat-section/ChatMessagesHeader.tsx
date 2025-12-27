"use client"

import type { FacebookConversation } from "@/features/conversation/types"
import { formatDate } from "@/lib/server"
import { flattenPhoneNumberVariants } from "@/lib/shared/types/phone-number-variants.type"
import clsx from "clsx"
import { FaSquarePhone } from "react-icons/fa6"
import { IoMdMail } from "react-icons/io"
import { LuMessageCircle as MessageCircle } from "react-icons/lu" 
import { RiExpandLeftLine } from "react-icons/ri"
import { MarkConversationAsUnreadButton } from "../conversation-actions/MarkConversationAsUnreadButton"
import { ToggleBlockUserButton } from "../conversation-actions/ToggleBlockUserButton"
import { ChatFacebookProfilePicture } from "./ChatFacebookProfilePicture"
import { useState, useRef, useEffect } from "react"
import type { SeenByUser } from "@/features/conversation/types"
import ConversationAssigneeSelector from "../conversation-actions/ConversationAssigneeSelector"

// Component riêng cho tooltip người xem
function SeenByTooltipComponent({
  seenBy,
  formatDate,
}: {
  seenBy: SeenByUser[]
  formatDate: (date: string | Date) => string
}) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  // Đóng tooltip khi click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isOpen])

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      <div className="text-[0.75rem] font-medium text-slate-500 leading-none cursor-help hover:text-slate-700 transition-colors">
        {seenBy[seenBy.length - 1].fullName} xem lúc{" "}
        {formatDate(seenBy[seenBy.length - 1].seenAt)}
        {seenBy.length > 1 && (
          <span className="ml-1 text-slate-400">(+{seenBy.length - 1})</span>
        )}
      </div>

      {/* Tooltip hiển thị danh sách người xem */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-1 z-50 pointer-events-auto">
          {/* Bridge element để dễ hover vào tooltip */}
          <div className="h-2 w-full absolute -top-2 left-0" />
          
          <div className="bg-slate-800 text-white text-xs rounded-lg shadow-lg py-2 px-3 pr-0 min-w-[220px] max-w-[300px]">
            <div className="font-semibold mb-2 pb-1 border-b border-slate-600">
              Người đã xem ({seenBy.length})
            </div>
            <div className="space-y-1.5 max-h-[200px] overflow-y-auto custom-scrollbar">
              {seenBy
                .slice()
                .reverse()
                .map((user, index) => (
                  <div
                    key={`${user.userId}-${index}`}
                    className="flex flex-col gap-0.5 py-1"
                  >
                    <div className="font-medium">{user.fullName}</div>
                    <div className="text-slate-300 text-[0.7rem]">
                      {formatDate(user.seenAt)}
                    </div>
                  </div>
                ))}
            </div>
          </div>
          {/* Arrow pointing up */}
          <div className="absolute bottom-full left-4 -mb-1">
            <div className="w-2 h-2 bg-slate-800 transform rotate-45"></div>
          </div>
        </div>
      )}
    </div>
  )
}

interface ChatHeaderProps {
  conversation?: FacebookConversation
  onToggleSidebarInfo?: () => void
  isSidebarInfoOpen?: boolean
  isSidebarInfoOverlay?: boolean
  onOpenConversationSidebar?: () => void
}

export default function ChatMessageHeader({
  conversation,
  onToggleSidebarInfo,
  isSidebarInfoOpen,
  isSidebarInfoOverlay,
  onOpenConversationSidebar,
}: ChatHeaderProps) {
  // Sử dụng profilePictureUrl đã được cached trong conversation
  const profilePictureUrl = conversation?.profilePictureUrl
  const phoneNumbers = flattenPhoneNumberVariants(conversation?.phoneNumbers)

  return (
    <div className="min-h-[60px] sm:min-h-[68px] max-h-[60px] sm:max-h-[68px] p-2 border-b border-line flex items-center justify-between gap-2 sm:gap-3">
      <div className="flex items-center gap-2 lg:gap-3 min-w-0 flex-1">
        {/* Mobile: Button to open conversation sidebar */}
        {onOpenConversationSidebar && (
          <button
            type="button"
            onClick={onOpenConversationSidebar}
            className="lg:hidden p-2 rounded-md text-slate-600 hover:text-primary hover:bg-slate-50 transition-colors"
            aria-label="Mở danh sách hội thoại"
          >
            <MessageCircle size={20} />
          </button>
        )}
        {/* Avatar */}
        <div className="relative shrink-0">
          <ChatFacebookProfilePicture
            src={profilePictureUrl}
            alt={conversation?.userName || "User"}
            size={44}
            className="min-w-[36px] min-h-[36px] max-w-[36px] max-h-[36px] sm:min-w-[44px] sm:min-h-[44px] sm:max-w-[44px] sm:max-h-[44px]"
            fallbackText={conversation?.userName}
          />
        </div>

        <div className="flex flex-col gap-0.5 min-w-0 flex-1">
          {/* User Name */}
          <div className="text-sm sm:text-[0.95rem] font-semibold flex items-center gap-2 sm:gap-3 truncate">
            {conversation?.userName || "Chưa chọn hội thoại"}
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 mt-0.5 sm:mt-1">
            <ConversationTypeBadge
              phoneNumbers={phoneNumbers}
              conversationType={conversation?.conversationType || "inbox"}
            />
            {conversation?.lastInboundMessageAt && (
              <div className="text-[0.75rem] font-medium text-slate-500 leading-none">
                {formatDate(conversation.lastInboundMessageAt)}
              </div>
            )}
            {conversation?.seenBy && conversation.seenBy.length > 0 && (
              <SeenByTooltipComponent
                seenBy={conversation.seenBy}
                formatDate={formatDate}
              />
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        {/* Assign selector */}
        {conversation && (
          <div className="hidden sm:flex items-center justify-end gap-2">
            <ToggleBlockUserButton
              channelId={conversation.channelId}
              psid={conversation.psid}
              isBlocked={conversation.isBlocked}
            />
            <MarkConversationAsUnreadButton conversationId={conversation.id} />
            <ConversationAssigneeSelector />
          </div>
        )}
        <div className="">
          <button
            type="button"
            onClick={onToggleSidebarInfo}
            disabled={!onToggleSidebarInfo}
            className={clsx(
              "p-1.5 sm:p-2 rounded-full text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-all duration-200 hover:scale-110 active:scale-95",
            )}
            title={isSidebarInfoOpen ? "Ẩn thông tin hội thoại" : "Hiện thông tin hội thoại"}
          >
            <RiExpandLeftLine
              size={18}
              className={clsx(
                "sm:w-5 sm:h-5 transition-transform duration-200",
                isSidebarInfoOpen && !isSidebarInfoOverlay && "rotate-180",
              )}
            />
          </button>
        </div>
      </div>
    </div>
  )
}

const ConversationTypeBadge = ({
  conversationType,
  phoneNumbers,
}: {
  conversationType: "inbox" | "comment"
  phoneNumbers: string[]
}) => {
  return (
    <div className="flex items-center gap-2">
      {phoneNumbers.length > 0 && (
        <div className="text-green-700">
          <FaSquarePhone className="w-4.5 h-4.5" />
        </div>
      )}
      <div className={clsx("text-slate-400")}>
        {conversationType === "inbox" ? (
          <IoMdMail className="h-4.5" />
        ) : (
          <MessageCircle className="h-4.5" />
        )}
      </div>
    </div>
  )
}
