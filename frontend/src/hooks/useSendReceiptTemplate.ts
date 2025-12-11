"use client"

import { sendReceiptTemplate } from "@/features/conversation/services"
import type { SendReceiptTemplateDto } from "@/features/conversation/dtos"
import { useCallback } from "react"
import { useMessageContext } from "@/context/MessageContext"
import { MessageType } from "@/lib/shared/enums/message.enum"

interface UseSendReceiptTemplateProps {
  conversationId?: string
  channelId?: string
  psid?: string
}

export function useSendReceiptTemplate({
  conversationId,
  channelId,
  psid,
}: UseSendReceiptTemplateProps) {
  const { setSending, onOptimisticAdd, onOptimisticUpdate } = useMessageContext()

  const handleSendReceipt = useCallback(
    async (receiptData: Omit<SendReceiptTemplateDto, "psid" | "conversationId" | "channelId">) => {
      if (!psid || !conversationId || !channelId) {
        throw new Error("Missing required parameters")
      }

      const tempId = `receipt-${Date.now()}`

      // Create optimistic message with receipt template data
      // Cấu trúc giống backend: { data: [{ type: "template", payload: {...} }] }
      const optimisticMessage = {
        id: "-1",
        tempId,
        conversationId,
        senderPsid: psid,
        direction: "outbound" as const,
        sentAt: new Date().toISOString(),
        status: "sending" as const,
        messageType: MessageType.RECEIPT_TEMPLATE,
        attachments: {
          data: [
            {
              id: tempId,
              type: "template",
              size: null,
              url: null,
              payload: {
                template_type: "receipt",
                recipient_name: receiptData.recipient_name,
                order_number: receiptData.order_number,
                currency: receiptData.currency,
                payment_method: receiptData.payment_method,
                summary: receiptData.summary,
                elements: receiptData.elements,
                address: receiptData.address,
              },
            },
          ],
        },
      } as any

      onOptimisticAdd(optimisticMessage)
      setSending(true)

      try {
        const response = await sendReceiptTemplate({
          psid,
          conversationId,
          channelId,
          ...receiptData,
        })

        if (response.success) {
          // Message đã gửi thành công, đánh dấu "sent"
          // Real message sẽ arrive từ socket và logic auto-remove sẽ xử lý
          onOptimisticUpdate(tempId, { status: "sent" })
        } else {
          onOptimisticUpdate(tempId, {
            status: "failed",
            errorMessage: "Gửi receipt template thất bại",
          })
        }
      } catch (error: any) {
        const errorMsg = error.message || "Lỗi không xác định"
        onOptimisticUpdate(tempId, {
          status: "failed",
          errorMessage: errorMsg,
        })
      } finally {
        setSending(false)
      }
    },
    [psid, conversationId, channelId, onOptimisticAdd, onOptimisticUpdate, setSending],
  )

  return {
    handleSendReceipt,
  }
}
