import { buildQueryParams, httpRequest } from "@/lib/server"
import { FacebookConversation } from "../types"
import { PaginatedResult } from "@/lib/shared/types"
import {
  GetFacebookConversationsDto,
  GetFacebookConversationsByGroupIdsDto,
} from "../dto/get-facebook-conversations.dto"

/**
 * Lấy danh sách hội thoại theo channelId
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
 * Lấy danh sách hội thoại theo groupIds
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
 * Đánh dấu conversation đã đọc - reset unreadCount về 0
 * Được gọi khi user mở hộp thoại
 */
export async function markConversationAsRead(
  conversationId: number,
): Promise<FacebookConversation> {
  return await httpRequest(`/facebook/conversations/${conversationId}/mark-as-read`, {
    method: "POST",
  })
}
