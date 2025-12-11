import type { GetWebhookLogsDto } from "@/features/webhook/dto/get-webhook-logs.dto"
import { httpRequest } from "@/lib/server"
import type { PaginatedResult } from "@/lib/shared/types"
import type { WebhookLog } from "../types/webhook-logs.type"

/**
 * Lấy danh sách webhook logs (có phân trang, lọc theo source, event)
 */
export async function getWebhookLogs(
  params: GetWebhookLogsDto,
): Promise<PaginatedResult<WebhookLog>> {
  return httpRequest("/webhook/logs", { method: "POST", body: params })
}
