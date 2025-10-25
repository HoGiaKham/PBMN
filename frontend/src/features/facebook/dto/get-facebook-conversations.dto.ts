import { PaginatedQuery } from "@/lib/shared/types"

/**
 * DTO cho việc lấy danh sách hội thoại theo channelId
 */
export interface GetFacebookConversationsDto extends PaginatedQuery {
  channelId: number
  search?: string // Tìm kiếm theo tên conversation, tên channel, id channel
  tagIds?: number[] // Filter theo tags (AND logic - conversation phải có tất cả các tags)
  unread?: boolean // Filter chỉ lấy conversations chưa đọc
  hasPhone?: boolean // Filter theo có/không có số điện thoại
  readByMe?: boolean // Filter chỉ lấy conversations tôi đã xem
  fromDate?: Date // Filter theo thời gian bắt đầu (lastSendAt >= fromDate)
  toDate?: Date // Filter theo thời gian kết thúc (lastSendAt <= toDate)
}

/**
 * DTO cho việc lấy danh sách hội thoại theo groupIds
 */
export interface GetFacebookConversationsByGroupIdsDto extends PaginatedQuery {
  groupIds: number[]
  search?: string // Tìm kiếm theo tên conversation, tên channel, id channel
  tagIds?: number[] // Filter theo tags (AND logic - conversation phải có tất cả các tags)
  unread?: boolean // Filter chỉ lấy conversations chưa đọc
  hasPhone?: boolean // Filter theo có/không có số điện thoại
  readByMe?: boolean // Filter chỉ lấy conversations tôi đã xem
  fromDate?: Date // Filter theo thời gian bắt đầu (lastSendAt >= fromDate)
  toDate?: Date // Filter theo thời gian kết thúc (lastSendAt <= toDate)
}
