import type { PaginatedQuery } from "@/lib/shared/types"

export interface GetConversationsSearchDto extends PaginatedQuery {
  id: string
  type: "channel" | "group"
  search?: string
  tagIds?: string[]
  unread?: boolean
  hasPhone?: boolean
  readByMe?: boolean
  fromDate?: Date
  toDate?: Date
  adIds?: string[]
  conversationType?: "inbox" | "comment"
  assignedToMe?: boolean
}
