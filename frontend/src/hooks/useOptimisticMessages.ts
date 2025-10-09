"use client"

import { FacebookMessage } from "@/features/facebook/types"
import { useEffect, useState } from "react"

type MessageWithStatus = FacebookMessage & {
  status?: "sending" | "sent" | "failed"
  tempId?: string
}

// Hook quản lý optimistic message updates
export function useOptimisticMessages(messages: FacebookMessage[]) {
  const [optimisticMessages, setOptimisticMessages] = useState<MessageWithStatus[]>([])

  // Auto-remove optimistic messages khi real message arrive từ socket
  useEffect(() => {
    if (messages.length === 0 || optimisticMessages.length === 0) return

    const latestMessage = messages[messages.length - 1]
    const matchingOptimistic = optimisticMessages.find(
      (opt) =>
        opt.message === latestMessage.message &&
        opt.direction === latestMessage.direction &&
        Math.abs(new Date(opt.sentAt).getTime() - new Date(latestMessage.sentAt).getTime()) < 5000,
    )

    if (matchingOptimistic) {
      setOptimisticMessages((prev) =>
        prev.filter((msg) => msg.tempId !== matchingOptimistic.tempId),
      )
    }
  }, [messages, optimisticMessages])

  return {
    optimisticMessages,
    setOptimisticMessages,
  }
}
