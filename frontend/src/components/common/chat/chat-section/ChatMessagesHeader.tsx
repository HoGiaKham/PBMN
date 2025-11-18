"use client"

import { FacebookConversation } from "@/features/conversation/types"
import { formatDate } from "@/lib/server"
import { flattenPhoneNumberVariants } from "@/lib/shared/types/phone-number-variants.type"
import clsx from "clsx"
import Image from "next/image"
import { FaSquarePhone } from "react-icons/fa6"
import { IoMdMail } from "react-icons/io"
import { LuMessageCircle as MessageCircle } from "react-icons/lu"
import { ConversationAssigneeSelector } from "../conversation-assignee"
import { RiExpandLeftLine } from "react-icons/ri"

interface ChatHeaderProps {
  conversation?: FacebookConversation
  onToggleSidebarInfo?: () => void
  isSidebarInfoOpen?: boolean
  isSidebarInfoOverlay?: boolean
}

export default function ChatMessageHeader({
  conversation,
  onToggleSidebarInfo,
  isSidebarInfoOpen,
  isSidebarInfoOverlay,
}: ChatHeaderProps) {
  // Sử dụng profilePictureUrl đã được cached trong conversation
  const profilePictureUrl = conversation?.profilePictureUrl
  const phoneNumbers = flattenPhoneNumberVariants(conversation?.phoneNumbers)

  return (
    <div className="min-h-[68px] max-h-[68px] p-2 border-b border-line flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        {/* Avatar */}
        <div className="relative">
          <Image
            src={profilePictureUrl || "/images/avatar-placeholder.png"}
            alt={conversation?.userName || "User"}
            width={44}
            height={44}
            unoptimized={!!profilePictureUrl} // Disable Next.js Image optimization cho API route (trả về image trực tiếp)
            className="min-w-[44px] min-h-[44px] max-w-[44px] max-h-[44px] rounded-full object-cover"
            onError={(e) => {
              const img = e.target as HTMLImageElement
              img.src = "/images/avatar-placeholder.png"
            }}
          />
        </div>

        <div className="flex flex-col gap-0.5">
          {/* User Name */}
          <div className="text-[0.95rem] font-semibold flex items-center gap-3">
            {conversation?.userName || "Chưa chọn hội thoại"}
            {/* {conversation?.seenBy && conversation.seenBy.length > 0 && (
              <div className="text-[0.75rem] font-medium text-slate-500 leading-none flex items-center gap-1">
                {conversation.seenBy.length} <FaEye />
              </div>
            )} */}
          </div>
          <div className="flex items-center gap-2 mt-1">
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
              <div className="flex items-center gap-4">
                <div className="text-[0.75rem] font-medium text-slate-500 leading-none">
                  {conversation.seenBy[conversation.seenBy.length - 1].fullName} xem lúc{" "}
                  {formatDate(conversation.seenBy[conversation.seenBy.length - 1].seenAt)}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {/* Assign selector */}
        {conversation && (
          <div className="flex items-center justify-end">
            <ConversationAssigneeSelector />
          </div>
        )}
        <div className="">
          <button
            type="button"
            onClick={onToggleSidebarInfo}
            disabled={!onToggleSidebarInfo}
            className={clsx(
              "p-2 rounded-full text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-all duration-200 hover:scale-110 active:scale-95"
            )}
            title={
              isSidebarInfoOpen
                ? "Ẩn thông tin hội thoại"
                : "Hiện thông tin hội thoại"
            }
          >
            <RiExpandLeftLine
              size={20}
              className={clsx(
                "transition-transform duration-200",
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
