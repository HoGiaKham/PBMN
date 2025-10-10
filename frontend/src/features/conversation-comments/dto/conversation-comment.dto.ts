/**
 * DTO tạo comment mới
 */
export interface CreateConversationCommentDto {
  conversationId: number
  content: string
}

/**
 * DTO cập nhật comment
 */
export interface UpdateConversationCommentDto {
  content: string
}

