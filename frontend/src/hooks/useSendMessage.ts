"use client"

import {
  sendFacebookMessage,
  uploadFacebookAttachments,
} from "@/features/facebook/services/facebook-message-service"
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
    async (messageText?: string, files?: File[]) => {
      // Validate: phải có message hoặc files
      if (
        ((!messageText || !messageText.trim()) && (!files || files.length === 0)) ||
        sending ||
        !psid ||
        !conversationId ||
        !channelId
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
      }

      onOptimisticAdd(optimisticMessage)
      setSending(true)

      try {
        let attachments: Array<{ id: string; type: "image" | "video" | "audio" | "file" | "template" }> | undefined = undefined

        // Upload files nếu có - trực tiếp lên Facebook qua backend
        if (files && files.length > 0) {
          try {
            attachments = await uploadFacebookAttachments(files, channelId)
          } catch (error) {
            console.error("Upload attachments thất bại:", error)
            throw new Error("Upload attachments thất bại: " + (error as Error).message)
          }
        }

        const success = await sendFacebookMessage({
          psid,
          conversationId,
          channelId,
          message: messageText,
          attachments,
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
        alert("❌ Lỗi khi gửi tin nhắn: " + (error as Error).message)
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
