"use client"

import { markConversationAsUnread } from "@/features/conversation/services"
import { showSuccessToast, showErrorToast } from "@/components/common/ToastMessage"
import { useConversationsContext } from "@/context/ConversationsContext"
import { LuBookmark } from "react-icons/lu"
import { useState, useCallback } from "react"
import clsx from "clsx"

interface MarkConversationAsUnreadButtonProps {
  conversationId: string
  className?: string
}

export function MarkConversationAsUnreadButton({
  conversationId,
  className,
}: MarkConversationAsUnreadButtonProps) {
  const [isMarkingUnread, setIsMarkingUnread] = useState(false)
  const { updateConversation, setSelectedId } = useConversationsContext()

  const handleMarkAsUnread = useCallback(async () => {
    if (!conversationId || isMarkingUnread) return

    setIsMarkingUnread(true)
    try {
      const updatedConversation = await markConversationAsUnread(conversationId)

      // Cập nhật conversation trong state với isRead = false
      updateConversation(conversationId, {
        ...updatedConversation,
        isRead: false,
      })

      // Nếu conversation đang được select, cập nhật nó thông qua setSelectedId
      setSelectedId(conversationId, {
        ...updatedConversation,
        isRead: false,
      })

      showSuccessToast({
        title: "Đã đánh dấu chưa đọc",
        content: "Hội thoại đã được đánh dấu là chưa đọc",
      })
    } catch (error: any) {
      showErrorToast({
        title: "Không thể đánh dấu chưa đọc",
        content: error?.message || "Vui lòng thử lại sau",
      })
    } finally {
      setIsMarkingUnread(false)
    }
  }, [conversationId, isMarkingUnread, updateConversation, setSelectedId])

  return (
    <button
      type="button"
      onClick={handleMarkAsUnread}
      disabled={isMarkingUnread || !conversationId}
      className={clsx(
        "p-2 rounded-full text-slate-600 hover:text-orange-600 hover:bg-orange-50 transition-all duration-200 hover:scale-110 active:scale-95",
        isMarkingUnread && "opacity-50 cursor-not-allowed",
        className,
      )}
      title="Đánh dấu chưa đọc"
    >
      <LuBookmark size={20} />
    </button>
  )
}

