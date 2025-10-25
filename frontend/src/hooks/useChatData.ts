"use client"

import { showToast } from "@/components/common/ToastMessage"
import {
  useChatMessage,
  useConversationUpdate,
  useTagAssigned,
  useTagUnassigned,
} from "@/context/ChatEventContext"
import { Tag } from "@/features/conversation-tags/types/tag.types"
import { FacebookMessage } from "@/features/facebook/dto"
import {
  getFacebookMessages,
  syncFacebookMessages,
} from "@/features/facebook/services/facebook-message-service"
import { FacebookConversation } from "@/features/facebook/types"
import { useCallback, useEffect } from "react"

interface UseChatDataProps {
  selectedId: number | undefined
  setMessages: (m: FacebookMessage[] | ((prev: FacebookMessage[]) => FacebookMessage[])) => void
  addMessage: (m: FacebookMessage) => void
  updateConversation: (c: FacebookConversation) => void
  setLoadingMessages: (l: boolean) => void
  setLoading: (l: boolean) => void
  assignTagToConversation: (conversationId: number, tag: Tag) => void
  unassignTagFromConversation: (conversationId: number, tagId: number) => void
}

/**
 * useChatData
 *
 * Hook quản lý toàn bộ logic liên quan đến messages và realtime updates cho một conversation.
 *
 * Chức năng:
 * 1. Fetch messages khi chọn conversation mới (auto clear messages cũ)
 * 2. Subscribe các socket events: new message, conversation update, tag assigned/unassigned
 * 3. Cung cấp methods: handleSync (đồng bộ từ Facebook), handleReload (tải lại messages)
 *
 * Cách dùng:
 * ```tsx
 * const { handleSync, handleReload } = useChatData({
 *   selectedId,
 *   setMessages,
 *   addMessage,
 *   updateConversation,
 *   setLoadingMessages,
 *   setLoading,
 *   assignTagToConversation,
 *   unassignTagFromConversation,
 * })
 * ```
 *
 * @param selectedId - ID của conversation đang được chọn
 * @param setMessages - Hàm set toàn bộ messages
 * @param addMessage - Hàm thêm 1 message mới (từ socket)
 * @param updateConversation - Hàm cập nhật conversation trong list
 * @param setLoadingMessages - Hàm set trạng thái loading messages
 * @param setLoading - Hàm set trạng thái loading chung
 * @param assignTagToConversation - Hàm gán tag vào conversation
 * @param unassignTagFromConversation - Hàm gỡ tag khỏi conversation
 *
 * @returns { handleSync, handleReload } - Methods để sync/reload data
 */
export function useChatData({
  selectedId,
  setMessages,
  addMessage,
  updateConversation,
  setLoadingMessages,
  setLoading,
  assignTagToConversation,
  unassignTagFromConversation,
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
        if (msg.direction === "inbound") {
          showToast({
            status: "new_message",
            title: msg.senderName || "Tin nhắn mới",
            content: msg.message,
          })
        }
        if (msg.conversationId === selectedId) addMessage(msg)
      },
      [selectedId, addMessage],
    ),
  )

  // Socket: conversation update
  useConversationUpdate(useCallback(updateConversation, [updateConversation]))

  // Socket: tag assigned
  useTagAssigned(
    useCallback(
      (payload) => {
        assignTagToConversation(payload.conversationId, payload.tag)
      },
      [assignTagToConversation],
    ),
  )

  // Socket: tag unassigned
  useTagUnassigned(
    useCallback(
      (payload) => {
        unassignTagFromConversation(payload.conversationId, payload.tagId)
      },
      [unassignTagFromConversation],
    ),
  )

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
