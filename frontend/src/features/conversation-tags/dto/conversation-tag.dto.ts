/**
 * DTO tạo tag mới
 */
export interface CreateConversationTagDto {
  conversationId: number
  tagName: string
  color?: string // Hex color: #RRGGBB
}

/**
 * DTO cập nhật tag
 */
export interface UpdateConversationTagDto {
  tagName?: string
  color?: string
}

