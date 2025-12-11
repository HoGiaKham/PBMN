import { buildQueryParams, httpRequest } from "@/lib/server"
import type { HttpResult, PaginatedResult } from "@/lib/shared/types"
import type { BroadcastNotificationDto } from "../dto/broadcast-notification.dto"
import type { GetNotificationsDto } from "../dto/get-notifications.dto"
import type { UpdateNotificationDto } from "../dto/update-notification.dto"
import type { Notification } from "../types/notification.type"

// Lấy danh sách thông báo
export async function getNotifications(
  data: Partial<GetNotificationsDto>,
): Promise<PaginatedResult<Notification>> {
  const query = buildQueryParams(data)
  return httpRequest(`/notifications`, { method: "GET", query })
}

// Đánh dấu đã đọc / bỏ đã đọc notification
export async function markNotificationRead(
  id: string,
  dto: UpdateNotificationDto,
): Promise<HttpResult> {
  return httpRequest(`/notifications/${id}/read`, { method: "PUT", body: dto })
}

// Push thông báo cho tất cả user
export async function broadcastNotification(dto: BroadcastNotificationDto): Promise<HttpResult> {
  return httpRequest("/notifications/broadcast", { method: "POST", body: dto })
}
