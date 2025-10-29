"use client"

import { sendFacebookMessage } from "@/features/facebook/services/facebook-message-service"
import { FacebookMessage, MessageType } from "@/features/facebook/dto"
import { useCallback } from "react"
import { useMessageContext } from "@/context/MessageContext"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"

export type MessageWithStatus = FacebookMessage & {
  status?: "sending" | "sent" | "failed"
  tempId?: string
  errorMessage?: string
}

interface UseSendMessageProps {
  conversationId?: number
  channelId?: number
  psid?: string
}

// Hook quản lý gửi tin nhắn và optimistic updates
export function useSendMessage({ conversationId, channelId, psid }: UseSendMessageProps) {
  const { sending, setSending, onOptimisticAdd, onOptimisticUpdate } = useMessageContext()
  const { currentUser } = useAuthStore()

  const handleSend = useCallback(
    async (
      messageText?: string,
      attachments?: Array<{ id: string; type: "image" | "video" | "audio" | "file" | "template"; name?: string }>,
    ) => {
      // Validate: phải có message hoặc attachments
      if (
        ((!messageText || !messageText.trim()) && (!attachments || attachments.length === 0)) ||
        sending ||
        !psid ||
        !conversationId ||
        !channelId ||
        !currentUser
      )
        return

      const tempId = `temp-${Date.now()}`

      // Create optimistic message
      const optimisticMessage: MessageWithStatus = {
        id: -1,
        tempId,
        conversationId,
        message: messageText || "",
        senderPsid: psid,
        direction: "outbound",
        sentAt: new Date().toISOString(),
        status: "sending",
        messageType: MessageType.MESSAGE,
        internalUser: {
          id: currentUser?.id,
          username: currentUser?.username,
          fullName: currentUser?.fullName,
        },
      }

      onOptimisticAdd(optimisticMessage)
      setSending(true)

      try {
        const response = await sendFacebookMessage({
          psid,
          conversationId,
          channelId,
          message: messageText,
          attachments,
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
