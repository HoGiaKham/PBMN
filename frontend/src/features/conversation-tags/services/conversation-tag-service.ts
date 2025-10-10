import { httpRequest } from "@/lib/server"
import { ConversationTag } from "../types/conversation-tag.type"
import { CreateConversationTagDto, UpdateConversationTagDto } from "../dto/conversation-tag.dto"

/**
 * Lấy tất cả tags của một conversation
 * 
 * @param conversationId - ID của conversation
 * @returns Array of tags
 */
export async function getConversationTags(conversationId: number): Promise<ConversationTag[]> {
  return await httpRequest(`/conversation-tags/conversation/${conversationId}`, {
    method: "GET",
  })
}

/**
 * Tạo tag mới cho conversation
 * 
 * @param dto - { conversationId, tagName, color? }
 * @returns Created tag
 */
export async function createConversationTag(dto: CreateConversationTagDto): Promise<ConversationTag> {
  return await httpRequest("/conversation-tags", {
    method: "POST",
    body: dto,
  })
}

/**
 * Cập nhật tag
 * 
 * @param id - Tag ID
 * @param dto - { tagName?, color? }
 * @returns Updated tag
 */
export async function updateConversationTag(
  id: number,
  dto: UpdateConversationTagDto,
): Promise<ConversationTag> {
  return await httpRequest(`/conversation-tags/${id}`, {
    method: "PUT",
    body: dto,
  })
}

/**
 * Xóa tag
 * 
 * @param id - Tag ID
 * @returns Success status
 */
export async function deleteConversationTag(id: number): Promise<{ success: boolean }> {
  return await httpRequest(`/conversation-tags/${id}`, {
    method: "DELETE",
  })
}

/**
 * Xóa tất cả tags của một conversation
 * 
 * @param conversationId - ID của conversation
 * @returns Success status
 */
export async function deleteAllConversationTags(conversationId: number): Promise<{ success: boolean }> {
  return await httpRequest(`/conversation-tags/conversation/${conversationId}`, {
    method: "DELETE",
  })
}

