import { GetWebhookLogsDto } from "@/features/webhook/dto/get-webhook-logs.dto"
import { buildQueryParams, httpRequest } from "@/lib/server"
import { WebhookLog } from "../types/webhook-logs.type"
import { PaginatedResult } from "@/lib/shared/types"

/**
 * Lấy danh sách webhook logs (có phân trang, lọc theo source, event)
 */
export async function getWebhookLogs(
  params: GetWebhookLogsDto,
): Promise<PaginatedResult<WebhookLog>> {
  const query = buildQueryParams<GetWebhookLogsDto>(params)
  return httpRequest("/webhook/logs", {
    method: "GET",
    query,
  })
}
