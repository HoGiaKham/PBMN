import { httpRequest } from "@/lib/server"
import { FacebookConversation } from "../types"
import { HttpResult, PaginatedResult } from "@/lib/shared/types"
import { GetConversationsSearchDto } from "../dtos"

export async function searchConversations(
  params: GetConversationsSearchDto,
): Promise<PaginatedResult<FacebookConversation>> {
  return await httpRequest(`/facebook/conversations/search`, {
    method: "POST",
    body: params,
  })
}

export async function markConversationAsRead(conversationId: string): Promise<FacebookConversation> {
  return await httpRequest(`/facebook/conversations/${conversationId}/mark-as-read`, {
    method: "POST",
  })
}

export async function markConversationAsUnread(conversationId: string): Promise<FacebookConversation> {
  return await httpRequest(`/conversations/${conversationId}/mark-as-unread`, {
    method: "PATCH",
  })
}

export async function addAssign(conversationId: string, assigneeUserId: string): Promise<HttpResult> {
  return await httpRequest(`/facebook/conversations/${conversationId}/assign`, {
    method: "POST",
    body: { userId: assigneeUserId },
  })
}

export async function removeAssign(conversationId: string): Promise<HttpResult> {
  return await httpRequest(`/facebook/conversations/${conversationId}/unassign`, {
    method: "POST",
  })
}


