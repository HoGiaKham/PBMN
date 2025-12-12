import type { NotificationStatus } from "./notification-status.type"
import type { NotificationType } from "./notification-type.type"
import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export interface Notification extends IdentifiableEntity, TimestampedEntity {
  userId: string | null
  type: NotificationType
  status: NotificationStatus
  title: string
  content: string
  isRead: boolean
  readAt: string | null
  meta?: Record<string, unknown> | null
}
