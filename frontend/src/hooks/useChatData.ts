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
  syncFacebookMessages,
} from "@/features/facebook/services/facebook-message-service"
import { FacebookConversation } from "@/features/facebook/types"
import { useCallback, useEffect } from "react"
import { useQueryClient } from "@tanstack/react-query"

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
  const queryClient = useQueryClient()

  // Clear messages khi đổi conversation
  // NOTE: Việc fetch messages giờ được xử lý bởi useMessagesInfiniteQuery trong ChatMessage component
  useEffect(() => {
    if (!selectedId) {
      setMessages([])
      return
    }
    // Chỉ clear messages, không fetch nữa
    setMessages([])
  }, [selectedId, setMessages])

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
        
        // Nếu message thuộc conversation đang xem, invalidate query để refetch
        if (msg.conversationId === selectedId) {
          // Thêm message vào cache thay vì refetch toàn bộ
          queryClient.setQueryData(
            ["facebook-messages", selectedId, 50],
            (old: any) => {
              if (!old) return old
              
              // Thêm message vào page cuối cùng (messages mới nhất)
              const newPages = [...old.pages]
              if (newPages.length > 0) {
                const lastPage = newPages[newPages.length - 1]
                // Check xem message đã tồn tại chưa
                const exists = lastPage.messages.some((m: FacebookMessage) => m.id === msg.id)
                if (!exists) {
                  lastPage.messages = [...lastPage.messages, msg]
                }
              }
              
              return {
                ...old,
                pages: newPages,
              }
            }
          )
          
          // Vẫn gọi addMessage để compatibility với code cũ
          addMessage(msg)
        }
      },
      [selectedId, addMessage, queryClient],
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
        // Invalidate messages query để refetch
        await queryClient.invalidateQueries({ 
          queryKey: ["facebook-messages", selectedId] 
        })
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
  }, [selectedId, setLoading, queryClient])

  // Reload messages
  const handleReload = useCallback(async () => {
    if (!selectedId) return
    try {
      setLoadingMessages(true)
      // Invalidate messages query để refetch
      await queryClient.invalidateQueries({ 
        queryKey: ["facebook-messages", selectedId] 
      })
    } catch (error) {
      console.error("Lỗi reload:", error)
    } finally {
      setLoadingMessages(false)
    }
  }, [selectedId, setLoadingMessages, queryClient])

  return { handleSync, handleReload }
}
