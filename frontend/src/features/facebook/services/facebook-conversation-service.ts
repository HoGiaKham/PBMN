import { buildQueryParams, httpRequest } from "@/lib/server"
import { FacebookConversation } from "../types"
import { PaginatedResult } from "@/lib/shared/types"
import {
  GetFacebookConversationsDto,
  GetFacebookConversationsByGroupIdsDto,
} from "../dto/get-facebook-conversations.dto"

/**
 * Lấy danh sách conversations theo channel ID (single chat)
 * Hỗ trợ: pagination, search (theo tên user, tên channel, ID channel)
 * 
 * @param params - { channelId, page?, limit?, search? }
 * @returns Paginated list of conversations
 */
export async function getFacebookConversations(
  params: GetFacebookConversationsDto,
): Promise<PaginatedResult<FacebookConversation>> {
  const { channelId, ...queryParams } = params
  const query = buildQueryParams(queryParams)
  return await httpRequest(`/facebook/conversations/${channelId}`, {
    method: "GET",
    query,
  })
}

/**
 * Lấy danh sách conversations theo nhiều channel IDs (multi-chat)
 * Hỗ trợ: pagination, search (theo tên user, tên channel, ID channel)
 * 
 * @param params - { groupIds, page?, limit?, search? }
 * @returns Paginated list of conversations từ nhiều channels
 */
export async function getFacebookConversationsByGroupIds(
  params: GetFacebookConversationsByGroupIdsDto,
): Promise<PaginatedResult<FacebookConversation>> {
  const query = buildQueryParams(params)
  return await httpRequest(`/facebook/conversations/groups`, {
    method: "GET",
    query,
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
