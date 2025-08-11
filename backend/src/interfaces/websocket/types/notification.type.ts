import { NotificationStatus } from "./notification-status.type";
import { NotificationType } from "./notification-type.type";

export interface NotificationPayload<M extends Record<string, any> = Record<string, any>> {
  id?: string;
  type: NotificationType;
  status: NotificationStatus;
  title?: string;
  content?: string;
  meta?: M;
  timestamp?: string;
}
