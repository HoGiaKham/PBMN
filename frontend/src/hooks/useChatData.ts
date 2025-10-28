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
import { useCallback } from "react"
import { useQueryClient } from "@tanstack/react-query"

interface UseChatDataProps {
  selectedId: number | undefined
  updateConversation: (c: FacebookConversation) => void
  setLoading: (l: boolean) => void
  assignTagToConversation: (conversationId: number, tag: Tag) => void
  unassignTagFromConversation: (conversationId: number, tagId: number) => void
}

/**
 * useChatData
 *
 * Hook quản lý toàn bộ logic liên quan đến realtime updates cho một conversation.
 *
 * Chức năng:
 * 1. Subscribe các socket events: new message, conversation update, tag assigned/unassigned
 * 2. Cập nhật React Query cache khi nhận message mới qua WebSocket
 * 3. Cung cấp method: handleSync (đồng bộ từ Facebook)
 *
 * Cách dùng:
 * ```tsx
 * const { handleSync } = useChatData({
 *   selectedId,
 *   updateConversation,
 *   setLoading,
 *   assignTagToConversation,
 *   unassignTagFromConversation,
 * })
 * ```
 *
 * @param selectedId - ID của conversation đang được chọn
 * @param updateConversation - Hàm cập nhật conversation trong list
 * @param setLoading - Hàm set trạng thái loading chung
 * @param assignTagToConversation - Hàm gán tag vào conversation
 * @param unassignTagFromConversation - Hàm gỡ tag khỏi conversation
 *
 * @returns { handleSync } - Method để sync data từ Facebook
 */
export function useChatData({
  selectedId,
  updateConversation,
  setLoading,
  assignTagToConversation,
  unassignTagFromConversation,
}: UseChatDataProps) {
  const queryClient = useQueryClient()

  // Socket: message mới
  useChatMessage(
    useCallback(
      (msg: FacebookMessage) => {
        // Show toast notification cho inbound messages
        if (msg.direction === "inbound") {
          showToast({
            status: "new_message",
            title: msg.senderName || "Tin nhắn mới",
            content: msg.message,
          })
        }
        
        // Cập nhật React Query cache - React Query sẽ tự động trigger re-render
        queryClient.setQueryData(
          ["facebook-messages", msg.conversationId, 50],
          (old: any) => {
            if (!old) return old
            
            // IMPORTANT: Pages có thứ tự [newest page, older page, oldest page]
            // Message mới cần được thêm vào page ĐẦU TIÊN (index 0), không phải cuối cùng
            const newPages = [...old.pages]
            if (newPages.length > 0) {
              const newestPage = { ...newPages[0] }
              
              // Check xem message đã tồn tại chưa
              const exists = newestPage.messages.some((m: FacebookMessage) => m.id === msg.id)
              if (!exists) {
                // Thêm message vào cuối array của page (message mới nhất)
                newestPage.messages = [...newestPage.messages, msg]
                newPages[0] = newestPage
              }
            }
            
            return {
              ...old,
              pages: newPages,
            }
          }
        )
      },
      [queryClient],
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

  return { handleSync }
}
