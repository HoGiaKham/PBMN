import { httpRequest } from "@/lib/server"
import type { FacebookConversation } from "../types"
import type { ConversationMetadata } from "../types/conversation-metadata.type"
import type { HttpResult, PaginatedResult } from "@/lib/shared/types"
import type { GetConversationsSearchDto } from "../dtos"

export async function searchConversations(
  params: GetConversationsSearchDto,
): Promise<PaginatedResult<FacebookConversation>> {
  return await httpRequest(`/conversations/search`, {
    method: "POST",
    body: params,
  })
}

export async function markConversationAsRead(
  conversationId: string,
): Promise<FacebookConversation> {
  return await httpRequest(`/conversations/${conversationId}/mark-as-read`, {
    method: "POST",
  })
}

export async function markConversationAsUnread(
  conversationId: string,
): Promise<FacebookConversation> {
  return await httpRequest(`/conversations/${conversationId}/mark-as-unread`, {
    method: "PATCH",
  })
}

export async function addAssign(
  conversationId: string,
  assigneeUserId: string,
): Promise<HttpResult> {
  return await httpRequest(`/conversations/${conversationId}/assign`, {
    method: "POST",
    body: { userId: assigneeUserId },
  })
}

export async function removeAssign(conversationId: string): Promise<HttpResult> {
  return await httpRequest(`/conversations/${conversationId}/unassign`, {
    method: "POST",
  })
}

import { buildQueryParams } from "@/lib/server"

/**
 * Lấy metadata của conversation (ads, tasks và orders liên quan)
 */
export async function getConversationMetadata(
  conversationId: string,
  params: { psid?: string; conversationId?: string } = {},
): Promise<ConversationMetadata> {
  const query = buildQueryParams({
    psid: params.psid,
    conversationId: params.conversationId,
  })

  return await httpRequest(`/conversations/${conversationId}/metadata`, {
    method: "GET",
    query,
  })
}

/**
 * Lấy inbox preview từ psid (optional - không bắt buộc)
 */
export async function getInboxPreview(
  psid: string,
  channelId: string,
): Promise<FacebookConversation | null> {
  const query = buildQueryParams({
    psid,
    conversationType: "inbox",
    channelId,
  })

  return await httpRequest(`/conversations/inbox-preview`, {
    method: "GET",
    query,
  })
}
