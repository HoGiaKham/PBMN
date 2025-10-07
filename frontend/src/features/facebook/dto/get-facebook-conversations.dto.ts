import { PaginatedQuery } from "@/lib/shared/types"

/**
 * DTO cho việc lấy danh sách hội thoại theo channelId
 */
export interface GetFacebookConversationsDto extends PaginatedQuery {
  channelId: number
}

/**
 * DTO cho việc lấy danh sách hội thoại theo groupIds
 */
export interface GetFacebookConversationsByGroupIdsDto extends PaginatedQuery {
  groupIds: number[]
}
