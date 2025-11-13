/**
 * DTO tạo comment mới
 */
export interface CreateConversationCommentDto {
  conversationId: string
  content: string
}

/**
 * DTO cập nhật comment
 */
export interface UpdateConversationCommentDto {
  content: string
}
