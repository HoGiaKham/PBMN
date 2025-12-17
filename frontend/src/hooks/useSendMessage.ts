"use client"

import { sendMessage } from "@/features/conversation/services"
import type { FacebookMessage } from "@/features/conversation/dtos"
import { MessageType } from "@/lib/shared/enums/message.enum"
import type { MessageAttachment } from "@/features/conversation-quick-reply-template/types/quick-reply-template.type"
import { useCallback } from "react"
import { useMessageContext } from "@/context/MessageContext"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"

export type MessageWithStatus = FacebookMessage & {
  status?: "sending" | "sent" | "failed"
  tempId?: string
  errorMessage?: string
  conversationId?: string
}

interface UseSendMessageProps {
  conversationId?: string
  channelId?: string
  psid?: string
}

// Hook quản lý gửi tin nhắn và optimistic updates
export function useSendMessage({ conversationId, channelId, psid }: UseSendMessageProps) {
  const { sending, setSending, onOptimisticAdd, onOptimisticUpdate } = useMessageContext()
  const { currentUser } = useAuthStore()

  const handleSend = useCallback(
    async (
      messageText?: string,
      attachments?: Array<MessageAttachment>,
      replyId?: string,
      replyMessageId?: string,
      commentId?: string,
    ) => {
      // Validate: phải có message hoặc attachments
      if (
        ((!messageText || !messageText.trim()) && (!attachments || attachments.length === 0)) ||
        sending ||
        !psid ||
        !channelId ||
        !currentUser
      )
        return

      const tempId = `temp-${Date.now()}`

      // Create optimistic message
      const optimisticMessage: MessageWithStatus = {
        id: "-1",
        tempId,
        conversationId: conversationId || "",
        message: messageText || "",
        senderPsid: psid,
        direction: "outbound",
        sentAt: new Date().toISOString(),
        status: "sending",
        messageType: MessageType.MESSAGE,
        internalUser: {
          id: currentUser ? String(currentUser.id) : "",
          username: currentUser?.username,
          fullName: currentUser?.fullName,
        },
      }

      onOptimisticAdd(optimisticMessage)
      setSending(true)

      try {
        // MessageAttachment đã đúng format với backend AttachmentInfo, không cần map lại
        const response = await sendMessage({
          provider: "facebook",
          psid,
          // conversationId,
          channelId,
          message: messageText,
          attachments, // MessageAttachment format = Backend AttachmentInfo format
          replyId, // Internal message ID
          replyMessageId, // Facebook message ID (mid)
          commentId, // Facebook comment ID (for private reply to comment)
        })

        if (response.success) {
          // Đánh dấu sent - real message sẽ arrive từ socket
          onOptimisticUpdate(tempId, {
            status: "sent",
          })
        } else {
          onOptimisticUpdate(tempId, { status: "failed", errorMessage: "Gửi tin nhắn thất bại" })
        }
      } catch (error: any) {
        const errorMsg = error.message || "Lỗi không xác định"
        onOptimisticUpdate(tempId, { status: "failed", errorMessage: errorMsg })
      } finally {
        setSending(false)
      }
    },
    [
      currentUser,
      sending,
      psid,
      conversationId,
      channelId,
      onOptimisticAdd,
      onOptimisticUpdate,
      setSending,
    ],
  )

  return {
    sending,
    handleSend,
  }
}
