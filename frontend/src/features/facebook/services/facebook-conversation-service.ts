import { httpRequest } from "@/lib/server"
import { FacebookConversation } from "../types"
import { HttpResult, PaginatedResult } from "@/lib/shared/types"
import { GetFacebookConversationsSearchDto } from "../dto/get-facebook-conversations.dto"

/**
 * Lấy danh sách conversations theo channel ID(s)
 * Hỗ trợ cả single channel (channelId) và multi-channel (channelIds)
 * Hỗ trợ: pagination, search (theo tên user, tên channel, ID channel), filter theo tags
 *
 * @param params - { channelId? hoặc channelIds?, page?, limit?, search?, tagIds?, ... }
 * @returns Paginated list of conversations
 */
export async function searchFacebookConversations(
  params: GetFacebookConversationsSearchDto,
): Promise<PaginatedResult<FacebookConversation>> {
  return await httpRequest(`/facebook/conversations/search`, {
    method: "POST",
    body: params,
  })
}

/**
 * Đánh dấu conversation đã đọc
 * Reset unreadCount về 0, set isRead = true
 *
 * Được gọi khi user click vào conversation trong sidebar
 * → UI update ngay, conversation không còn highlight
 *
 * @param conversationId - ID của conversation cần mark as read
 * @returns Updated conversation
 */
export async function markConversationAsRead(
  conversationId: number,
): Promise<FacebookConversation> {
  return await httpRequest(`/facebook/conversations/${conversationId}/mark-as-read`, {
    method: "POST",
  })
}

/**
 * Gán hội thoại cho user (assign)
 */
export async function addAssign(
  conversationId: number,
  assigneeUserId: number,
): Promise<HttpResult> {
  return await httpRequest(`/facebook/conversations/${conversationId}/assign`, {
    method: "POST",
    body: { userId: assigneeUserId },
  })
}

/**
 * Bỏ gán hội thoại (unassign)
 */
export async function removeAssign(conversationId: number): Promise<HttpResult> {
  return await httpRequest(`/facebook/conversations/${conversationId}/unassign`, {
    method: "POST",
  })
}
