import type { PaginatedQuery } from "@/lib/shared/types"

export interface GetConversationsSearchDto extends PaginatedQuery {
  id: string
  type: "channel" | "group"
  search?: string
  tagIds?: string[]
  unread?: boolean
  hasPhone?: boolean
  readByMe?: boolean
  fromDate?: string // Local ISO string (no Z) - backend will handle timezone conversion
  toDate?: string // Local ISO string (no Z) - backend will handle timezone conversion
  adIds?: string[]
  conversationType?: "inbox" | "comment"
  assignedToMe?: boolean
}
