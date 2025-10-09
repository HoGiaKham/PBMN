"use client"

import { sendFacebookMessage } from "@/features/facebook/services/facebook-message-service"
import { FacebookMessage } from "@/features/facebook/types"
import { AttachmentDto } from "@/features/facebook/dto/send-facebook-message.dto"
import { useCallback, useState } from "react"
import { prepareUpload } from "@/lib/server/uploadFile"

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
        (!messageText || !messageText.trim()) &&
        (!files || files.length === 0) ||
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
        let attachments: AttachmentDto[] | undefined = undefined

        // Upload files nếu có
        if (files && files.length > 0) {
          const uploadResults = await Promise.all(
            files.map(async (file) => {
              try {
                const result = await prepareUpload(file, {
                  destination: "facebook-messages",
                })
                return {
                  type: file.type.startsWith("image/")
                    ? ("image" as const)
                    : file.type.startsWith("video/")
                      ? ("video" as const)
                      : file.type.startsWith("audio/")
                        ? ("audio" as const)
                        : ("file" as const),
                  url: result.url,
                }
              } catch (error) {
                console.error("Upload file thất bại:", error)
                throw error
              }
            }),
          )

          attachments = uploadResults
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
