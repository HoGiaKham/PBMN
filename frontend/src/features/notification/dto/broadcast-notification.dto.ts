import type { NotificationStatus, NotificationType } from "../types"

export interface BroadcastNotificationDto {
  title: string
  content: string
  type: NotificationType
  status?: NotificationStatus
  meta?: Record<string, any>
}
