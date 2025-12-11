"use client"
import clsx from "clsx"
import type { ConversationListItem } from "@/features/chat-internal/types/chat-internal.types"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import { LuUser, LuUsers } from "react-icons/lu"

export default function RoomItem({
  conversation,
  onClick,
  active,
}: {
  conversation: ConversationListItem
  onClick: () => void
  active?: boolean
}) {
  const { currentUser } = useAuthStore()
  const currentUserId = currentUser?.id

  const { room, lastMessage } = conversation
  const participants = room.participants.filter(
    (participant) => participant.userId !== currentUserId,
  )

  const displayName =
    room.name ||
    participants
      .map(
        (participant) =>
          participant.user?.fullName || participant.user?.username || `#${participant.userId}`,
      )
      .join(", ") ||
    "Cuộc trò chuyện"

  const unreadCount = conversation.unreadCount ?? 0
  const isGroup = room.type === "GROUP" || participants.length > 1
  const Icon = isGroup ? LuUsers : LuUser

  return (
    <button
      onClick={onClick}
      className={clsx(
        "w-full text-left px-4 py-3 border-b border-line/60 hover:bg-slate-50 transition-colors",
        active && "bg-primary-bg/50",
      )}
    >
      <div className="flex items-center gap-3">
        <span
          className={clsx(
            "flex h-10 w-10 items-center justify-center rounded-full border",
            isGroup ? "border-primary text-primary" : "border-gray-300 text-gray-500",
          )}
        >
          <Icon size={18} />
        </span>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-[0.88rem] text-gray-800 truncate">{displayName}</p>
          <p className="text-[0.8rem] text-gray-500 truncate mt-1">
            {lastMessage ? lastMessage.content : "Chưa có tin nhắn"}
          </p>
        </div>
        {unreadCount > 0 && (
          <span className="ml-2 min-w-[24px] px-1.5 py-0.5 rounded-full bg-danger text-white text-xs font-semibold text-center">
            {unreadCount}
          </span>
        )}
      </div>
    </button>
  )
}
