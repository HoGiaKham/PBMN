import type { PaginatedQuery } from "@/lib/shared/types"
import { AdActionStatus } from "../types/enums/ad-action-log.enum"

export interface GetAdActionLogsDto extends PaginatedQuery {
  status?: AdActionStatus
  sourceAdId?: string
  patternName?: string
}
