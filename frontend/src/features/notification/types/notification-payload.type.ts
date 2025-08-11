import { NotificationStatus } from "./notification-status.type";
import { NotificationType } from "./notification-type.type";

export interface NotificationPayload {
  id?: string;
  type: NotificationType;
  status: NotificationStatus;
  title: string;
  content: string;
  meta?: any;
  timestamp?: string;
}
