// src/services/facebookAdActions.ts
import { buildQueryParams, httpRequest } from "@/lib/server"
import { PaginatedResult } from "@/lib/shared/types"
import { AdActionLog } from "../types/ad-action-log"
import { GetAdActionLogsDto } from "../dto/get-ad-action-logs.dto"

// [GET] /facebook/ad-actions/logs
export async function getAdActionLogs(
  params: Partial<GetAdActionLogsDto> = {},
): Promise<PaginatedResult<AdActionLog>> {
  const query = buildQueryParams(params)
  return httpRequest(`/facebook/ad-actions/logs`, { method: "GET", query })
}
