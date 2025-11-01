import { PaginatedQuery } from "@/lib/shared/types"

/**
 * DTO cho việc lấy danh sách hội thoại theo channel ID(s)
 * Hỗ trợ cả single channel (channelId) và multi-channel (channelIds)
 */
export interface GetFacebookConversationsSearchDto extends PaginatedQuery {
  channelId?: number // Single channel
  channelIds?: number[] // Multiple channels
  search?: string // Tìm kiếm theo tên conversation, tên channel, id channel
  tagIds?: string[] // Filter theo tags (AND logic - conversation phải có tất cả các tags)
  unread?: boolean // Filter chỉ lấy conversations chưa đọc
  hasPhone?: boolean // Filter theo có/không có số điện thoại
  readByMe?: boolean // Filter chỉ lấy conversations tôi đã xem
  fromDate?: Date // Filter theo thời gian bắt đầu (lastSendAt >= fromDate)
  toDate?: Date // Filter theo thời gian kết thúc (lastSendAt <= toDate)
}
