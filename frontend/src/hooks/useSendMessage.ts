"use client"

import {
  sendFacebookMessage,
  uploadFacebookAttachments,
} from "@/features/facebook/services/facebook-message-service"
import { FacebookMessage } from "@/features/facebook/dto"
import { useCallback, useState } from "react"

export type MessageWithStatus = FacebookMessage & {
  status?: "sending" | "sent" | "failed"
  tempId?: string
  errorMessage?: string
}

interface UseSendMessageProps {
  conversationId?: number
  channelId?: number
  psid?: string
  onOptimisticAdd: (msg: MessageWithStatus) => void
  onOptimisticUpdate: (tempId: string, status: "sending" | "sent" | "failed", errorMessage?: string) => void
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
            const uploadError = error as any
            const errorMsg = uploadError.message || "Upload attachments thất bại"
            console.error("Upload attachments failed:", uploadError)
            onOptimisticUpdate(tempId, "failed", errorMsg)
            setSending(false)
            return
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
          onOptimisticUpdate(tempId, "failed", "Gửi tin nhắn thất bại")
        }
      } catch (error: any) {
        const errorMsg = error.message || "Lỗi không xác định"
        onOptimisticUpdate(tempId, "failed", errorMsg)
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
