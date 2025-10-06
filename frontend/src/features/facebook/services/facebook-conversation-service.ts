import { buildQueryParams, httpRequest } from "@/lib/server"
import { FacebookConversation } from "../types"

/**
 * Lấy danh sách hội thoại theo channelId
 */
export async function getFacebookConversations(channelId: number): Promise<FacebookConversation[]> {
  return await httpRequest(`/facebook/conversations/${channelId}`, {
    method: "GET",
  })
}

/**
 * Lấy danh sách hội thoại theo channelId
 */
export async function getFacebookConversationsByGroupIds(groupIds: number[]):
  Promise<FacebookConversation[]> {
  const query = buildQueryParams({ groupIds });
  return await httpRequest(`/facebook/conversations/group-ids`, {
    method: "GET",
    query,
  })

}
