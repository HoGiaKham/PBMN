import { useMemo } from "react"
import { useFacebookPostDetailQuery } from "@/hooks/queries/usePostsQuery"
import type { FacebookConversation } from "@/features/conversation/types"
import type { Channel } from "@/features/channel/types"

interface UseFacebookPostForCommentProps {
  conversation: FacebookConversation
  channelMetadata?: Record<string, Channel>
}

/**
 * Hook để lấy thông tin bài viết Facebook cho conversation type "comment"
 * 
 * Logic:
 * - Chỉ gọi API khi conversationType === "comment"
 * - Parse conversationId từ format "psid_pageid_postid" thành "pageid_postid"
 * - Chỉ gọi API nếu format conversationId đúng
 * 
 * @param conversation - Conversation object
 * @param channelMetadata - Metadata của channels để lấy internalChannelId
 * @returns Query result với post detail hoặc undefined nếu không cần fetch
 */
export function useFacebookPostForComment({
  conversation,
  channelMetadata,
}: UseFacebookPostForCommentProps) {
  // Parse postId từ conversationId
  // Format: "psid_pageid_postid" -> cần lấy "pageid_postid"
  const { postId, shouldFetch } = useMemo(() => {
    // Kiểm tra conversation có tồn tại không
    if (!conversation || !conversation.conversationId) {
      return { postId: null, shouldFetch: false }
    }

    // Chỉ xử lý khi conversationType là "comment"
    if (conversation.conversationType !== "comment") {
      return { postId: null, shouldFetch: false }
    }

    const conversationId = conversation.conversationId

    // Kiểm tra format: phải có ít nhất 2 dấu gạch dưới (psid_pageid_postid)
    // Tách theo dấu gạch dưới và bỏ phần đầu (psid)
    const parts = conversationId.split("_")

    // Phải có ít nhất 3 phần: psid, pageid, postid
    if (parts.length < 3) {
      return { postId: null, shouldFetch: false }
    }

    // Bỏ phần đầu (psid), lấy phần còn lại (pageid_postid)
    // Nếu có nhiều dấu gạch dưới, vẫn lấy từ phần thứ 2 trở đi
    const postIdParts = parts.slice(1) // Bỏ phần đầu
    const postId = postIdParts.join("_") // Ghép lại bằng dấu gạch dưới

    // Validate: postId phải có format hợp lệ (ít nhất có pageid_postid)
    if (!postId || postId.split("_").length < 2) {
      return { postId: null, shouldFetch: false }
    }

    return { postId, shouldFetch: true }
  }, [conversation.conversationType, conversation.conversationId])

  // Lấy internalChannelId từ channelMetadata
  const internalChannelId = useMemo(() => {
    if (!conversation.channelId || !channelMetadata) {
      return undefined
    }

    const channel = channelMetadata[conversation.channelId]
    return channel?.id
  }, [conversation.channelId, channelMetadata])

  // Gọi API chỉ khi cần fetch và có đủ thông tin
  const query = useFacebookPostDetailQuery(
    shouldFetch && postId ? postId : null,
    {
      internalChannelId: internalChannelId ? String(internalChannelId) : undefined,
    },
  )

  return {
    ...query,
    postId,
    shouldFetch,
  }
}

