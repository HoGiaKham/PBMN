"use client"

import { Channel } from "@/features/channel/types"
import { FacebookConversation } from "@/features/facebook/types"
import { formatDate } from "@/lib/server"
import clsx from "clsx"
import { Mail, MessageCircle, PhoneCall } from "lucide-react"
import Image from "next/image"

interface ChatHeaderProps {
  conversation?: FacebookConversation
  channelMetadata?: Record<number, Channel>
}

export default function ChatMessageHeader({
  conversation,
  channelMetadata,
}: ChatHeaderProps) {

  return (
    <div className="min-h-[68px] max-h-[68px] p-2 border-b border-line flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        {/* Avatar */}
        <div className="relative">
          {conversation?.profilePicUrl ? (
            <div className="w-[44px] h-[44px] rounded-full bg-gray-300 animate-pulse" />
          ) : (
            <Image
              src={conversation?.profilePicUrl || "/images/avatar-placeholder.png"}
              alt={conversation?.userName || "User"}
              width={44}
              height={44}
              className="min-w-[44px] min-h-[44px] max-w-[44px] max-h-[44px] rounded-full object-cover"
            />
          )}
        </div>

        <div className="flex flex-col gap-0.5">
          {/* User Name */}
          <div className="text-[0.95rem] font-semibold">
            {conversation?.userName || "Chưa chọn hội thoại"}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <ConversationTypeBadge
              phoneNumbers={conversation?.phoneNumbers || []}
              conversationType={conversation?.conversationType || "inbox"}
              direction={conversation?.direction || "inbound"}
            />
            {conversation?.lastMessageAt && (
              <div className="text-[0.75rem] font-medium text-slate-500 leading-none">
                {formatDate(conversation.lastMessageAt)}
              </div>
            )}
            {conversation?.seenBy && conversation.seenBy.length > 0 && (
              <div className="text-[0.75rem] font-medium text-slate-500 leading-none">
                {conversation.seenBy.length} người đã xem
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

const ConversationTypeBadge = ({
  conversationType,
  phoneNumbers,
  direction
}: { conversationType: "inbox" | "comment", phoneNumbers: string[], direction: "inbound" | "outbound" }) => {
  return (
    <div className="flex items-center gap-2">
      {phoneNumbers.length > 0 && (
        <div className="text-green-700">
          <PhoneCall className="w-4 h-4" />
        </div>
      )}
      <div className={clsx(
        "",
        direction === "inbound" ? "text-red-700" : "text-slate-500"
      )}>
        {conversationType === "inbox" ? <Mail className="w-3.5 h-3.5" /> : <MessageCircle className="w-3.5 h-3.5" />}
      </div>
    </div>
  )
}