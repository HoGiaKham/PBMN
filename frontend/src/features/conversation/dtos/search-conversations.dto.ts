import { PaginatedQuery } from "@/lib/shared/types"

export interface GetConversationsSearchDto extends PaginatedQuery {
  channelId?: string
  channelIds?: string[]
  search?: string
  tagIds?: string[]
  unread?: boolean
  hasPhone?: boolean
  readByMe?: boolean
  fromDate?: Date
  toDate?: Date
  adIds?: string[]
}


