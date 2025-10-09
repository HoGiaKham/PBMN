"use client"

import { sendFacebookMessage } from "@/features/facebook/services/facebook-message-service"
import { FacebookMessage } from "@/features/facebook/types"
import { useCallback, useState } from "react"

type MessageWithStatus = FacebookMessage & {
  status?: "sending" | "sent" | "failed"
  tempId?: string
}

interface UseSendMessageProps {
  conversationId?: number
  channelId?: number
  psid?: string
  onOptimisticAdd: (msg: MessageWithStatus) => void
  onOptimisticUpdate: (tempId: string, status: "sending" | "sent" | "failed") => void
  onOptimisticRemove: (tempId: string) => void
}

// Hook quản lý gửi tin nhắn và optimistic updates
export function useSendMessage({
  conversationId,
  channelId,
  psid,
  onOptimisticAdd,
  onOptimisticUpdate,
  onOptimisticRemove,
}: UseSendMessageProps) {
  const [sending, setSending] = useState(false)

  const handleSend = useCallback(
    async (messageText: string) => {
      if (!messageText.trim() || sending || !psid || !conversationId || !channelId) return

      const tempId = `temp-${Date.now()}`

      // Create optimistic message
      const optimisticMessage: MessageWithStatus = {
        id: -1,
        tempId,
        conversationId,
        message: messageText,
        senderPsid: psid,
        direction: "outbound",
        sentAt: new Date().toISOString(),
        status: "sending",
      }

      onOptimisticAdd(optimisticMessage)
      setSending(true)

      try {
        const success = await sendFacebookMessage({
          psid,
          conversationId,
          channelId,
          message: messageText,
        })

        if (success) {
          // Auto-remove khi real message arrive từ socket (fallback: 5s)
          setTimeout(() => {
            onOptimisticRemove(tempId)
          }, 5000)
        } else {
          onOptimisticUpdate(tempId, "failed")
          alert("❌ Gửi tin nhắn thất bại")
        }
      } catch (error) {
        console.error(error)
        onOptimisticUpdate(tempId, "failed")
      } finally {
        setSending(false)
      }
    },
    [
      sending,
      psid,
      conversationId,
      channelId,
      onOptimisticAdd,
      onOptimisticUpdate,
      onOptimisticRemove,
    ],
  )

  return {
    sending,
    handleSend,
  }
}
