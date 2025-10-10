"use client"

import { useCallback, useEffect } from "react"
import {
  getFacebookMessages,
  syncFacebookMessages,
} from "@/features/facebook/services/facebook-message-service"
import { FacebookMessage } from "@/features/facebook/dto"
import { FacebookConversation } from "@/features/facebook/types"
import { showToast } from "@/components/common/ToastMessage"
import { useChatMessage, useConversationUpdate } from "@/context/ChatEventContext"

interface UseChatDataProps {
  selectedId: number | undefined
  setMessages: (m: FacebookMessage[] | ((prev: FacebookMessage[]) => FacebookMessage[])) => void
  addMessage: (m: FacebookMessage) => void
  updateConversation: (c: FacebookConversation) => void
  setLoadingMessages: (l: boolean) => void
  setLoading: (l: boolean) => void
}

// Hook quản lý fetch messages và realtime updates
export function useChatData({
  selectedId,
  setMessages,
  addMessage,
  updateConversation,
  setLoadingMessages,
  setLoading,
}: UseChatDataProps) {
  // Fetch messages khi chọn conversation
  useEffect(() => {
    if (!selectedId) {
      setMessages([])
      return
    }

    // Clear messages NGAY LẬP TỨC khi đổi conversation
    setMessages([])
    setLoadingMessages(true)

    const fetchMessages = async () => {
      try {
        const data = await getFacebookMessages(selectedId)
        setMessages(data)
      } catch (error) {
        console.error("Lỗi tải tin nhắn:", error)
        setMessages([])
      } finally {
        setLoadingMessages(false)
      }
    }

    fetchMessages()
  }, [selectedId, setMessages, setLoadingMessages])

  // Socket: message mới
  useChatMessage(
    useCallback(
      (msg: FacebookMessage) => {
        if (msg.conversationId === selectedId) addMessage(msg)
      },
      [selectedId, addMessage],
    ),
  )

  // Socket: conversation update
  useConversationUpdate(useCallback(updateConversation, [updateConversation]))

  // Sync từ Facebook
  const handleSync = useCallback(async () => {
    if (!selectedId) return
    try {
      setLoading(true)
      const result = await syncFacebookMessages(selectedId)
      if (result) {
        const data = await getFacebookMessages(selectedId)
        setMessages(data)
        showToast({
          status: "success",
          type: "SUCCESS",
          title: "Đồng bộ tin nhắn",
          content: "Tin nhắn đã được đồng bộ thành công.",
        })
      }
    } catch (error) {
      console.error("Lỗi sync:", error)
    } finally {
      setLoading(false)
    }
  }, [selectedId, setMessages, setLoading])

  // Reload messages
  const handleReload = useCallback(async () => {
    if (!selectedId) return
    try {
      setLoadingMessages(true)
      const data = await getFacebookMessages(selectedId)
      setMessages(data)
    } catch (error) {
      console.error("Lỗi reload:", error)
    } finally {
      setLoadingMessages(false)
    }
  }, [selectedId, setMessages, setLoadingMessages])

  return { handleSync, handleReload }
}
