import { httpRequest } from "@/lib/server"
import type { ConversationComment } from "../types/conversation-comment.type"
import type {
  CreateConversationCommentDto,
  UpdateConversationCommentDto,
} from "../dto/conversation-comment.dto"

/**
 * Lấy tất cả comments của một conversation
 *
 * @param conversationId - ID của conversation
 * @returns Array of comments (sorted by createdAt ASC)
 */
export async function getConversationComments(
  conversationId: string,
): Promise<ConversationComment[]> {
  return await httpRequest(`/conversation-comments/conversation/${conversationId}`, {
    method: "GET",
  })
}

/**
 * Tạo comment mới
 *
 * @param dto - { conversationId, content }
 * @returns Created comment
 */
export async function createConversationComment(
  dto: CreateConversationCommentDto,
): Promise<ConversationComment> {
  return await httpRequest("/conversation-comments", {
    method: "POST",
    body: dto,
  })
}

/**
 * Cập nhật comment (chỉ người tạo)
 *
 * @param id - Comment ID
 * @param dto - { content }
 * @returns Updated comment
 */
export async function updateConversationComment(
  id: string,
  dto: UpdateConversationCommentDto,
): Promise<ConversationComment> {
  return await httpRequest(`/conversation-comments/${id}`, {
    method: "PUT",
    body: dto,
  })
}

/**
 * Xóa comment (chỉ người tạo)
 *
 * @param id - Comment ID
 * @returns Success status
 */
export async function deleteConversationComment(id: string): Promise<{ success: boolean }> {
  return await httpRequest(`/conversation-comments/${id}`, {
    method: "DELETE",
  })
}

/**
 * Xóa tất cả comments của một conversation
 *
 * @param conversationId - ID của conversation
 * @returns Success status
 */
export async function deleteAllConversationComments(
  conversationId: string,
): Promise<{ success: boolean }> {
  return await httpRequest(`/conversation-comments/conversation/${conversationId}`, {
    method: "DELETE",
  })
}
