import { NotificationStatus } from "src/domains/notifications/application/enums/notification-status.enum";
import { NotificationType } from "src/domains/notifications/application/enums/notification-type.enum";

export interface NotificationPayload<
  M extends Record<string, any> = Record<string, any>,
> {
  id?: string;
  type: NotificationType;
  status: NotificationStatus;
  title?: string;
  content?: string;
  meta?: M;
  timestamp?: string;
}
