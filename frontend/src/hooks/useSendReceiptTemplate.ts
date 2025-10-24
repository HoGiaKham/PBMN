"use client"

import { sendReceiptTemplate, SendReceiptTemplateDto } from "@/features/facebook/services/facebook-message-service"
import { useCallback } from "react"
import { useMessageContext } from "@/context/MessageContext"

interface UseSendReceiptTemplateProps {
  conversationId?: number
  channelId?: number
  psid?: string
}

export function useSendReceiptTemplate({
  conversationId,
  channelId,
  psid,
}: UseSendReceiptTemplateProps) {
  const { setSending, onOptimisticAdd, onOptimisticUpdate, onOptimisticRemove } = useMessageContext()

  const handleSendReceipt = useCallback(
    async (receiptData: Omit<SendReceiptTemplateDto, 'psid' | 'conversationId' | 'channelId'>) => {
      if (!psid || !conversationId || !channelId) {
        throw new Error("Missing required parameters")
      }

      const tempId = `receipt-${Date.now()}`

      // Create optimistic message
      const optimisticMessage = {
        id: -1,
        tempId,
        conversationId,
        message: `Receipt: ${receiptData.order_number}`,
        senderPsid: psid,
        direction: "outbound" as const,
        sentAt: new Date().toISOString(),
        status: "sending" as const,
      }

      onOptimisticAdd(optimisticMessage)
      setSending(true)

      try {
        const success = await sendReceiptTemplate({
          psid,
          conversationId,
          channelId,
          ...receiptData,
        })

        if (success) {
          // Auto-remove when real message arrives from socket (fallback: 5s)
          setTimeout(() => {
            onOptimisticRemove(tempId)
          }, 5000)
        } else {
          onOptimisticUpdate(tempId, "failed", "Gửi receipt template thất bại")
        }
      } catch (error: any) {
        const errorMsg = error.message || "Lỗi không xác định"
        onOptimisticUpdate(tempId, "failed", errorMsg)
      } finally {
        setSending(false)
      }
    },
    [psid, conversationId, channelId, onOptimisticAdd, onOptimisticUpdate, onOptimisticRemove, setSending]
  )

  return {
    handleSendReceipt,
  }
}
