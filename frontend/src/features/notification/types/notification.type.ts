import { NotificationStatus } from "./notification-status.type";
import { NotificationType } from "./notification-type.type";

export interface Notification {
  id: number;
  userId: number | null;
  type: NotificationType;
  status: NotificationStatus;
  title: string;
  content: string;
  isRead: boolean;
  readAt: Date | null;
  meta?: Record<string, unknown> | null;
  createdAt: Date;
  updatedAt: Date;
}
