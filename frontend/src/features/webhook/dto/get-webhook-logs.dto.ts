import { PaginatedQuery } from "@/lib/shared/types"

export interface GetWebhookLogsDto extends PaginatedQuery {
  source?: string
  event?: string
  search?: string
}
