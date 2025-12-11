import type { PaginatedQuery } from "@/lib/shared/types"

export interface GetWebhookLogsDto extends PaginatedQuery {
  source?: string
  event?: string
  events?: string // Filter theo event trong metadata.events array
  search?: string
}
