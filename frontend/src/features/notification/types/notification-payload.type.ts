import type { NotificationStatus } from "./notification-status.type"
import type { NotificationType } from "./notification-type.type"

export interface NotificationPayload {
  id?: string
  type: NotificationType
  status: NotificationStatus
  title: string
  content: string
  meta?: any
  timestamp?: string
}
