import { buildQueryParams, httpRequest } from '@/lib'
import { HttpResult, PaginationResult } from '@/lib/types'
import { BroadcastNotificationDto } from '../dto/broadcast-notification.dto'
import { GetNotificationsDto } from '../dto/get-notifications.dto'
import { UpdateNotificationDto } from '../dto/update-notification.dto'
import { Notification } from '../types/notification.type'

// Lấy danh sách thông báo
export async function getNotifications(data: Partial<GetNotificationsDto>): Promise<PaginationResult<Notification>> {
  const query = buildQueryParams(data)
  return httpRequest(`/notifications`, { method: 'GET', query })
}

// Đánh dấu đã đọc / bỏ đã đọc notification
export async function markNotificationRead(id: number, dto: UpdateNotificationDto): Promise<HttpResult> {
  return httpRequest(`/notifications/${id}/read`, { method: 'PUT', body: dto })
}

// Xóa notification
export async function deleteNotification(id: number): Promise<HttpResult> {
  return httpRequest(`/notifications/${id}`, { method: 'DELETE' })
}

// Push thông báo cho tất cả user
export async function broadcastNotification(dto: BroadcastNotificationDto): Promise<HttpResult> {
  return httpRequest('/notifications/broadcast', { method: 'POST', body: dto })
}
