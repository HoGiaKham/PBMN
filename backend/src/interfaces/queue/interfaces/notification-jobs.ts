import { NotificationPayload } from "src/shared/types/notification.type";

export interface NotificationByPermissionJob {
  permission: string; // Permission action name
  payload: NotificationPayload; // Notification payload
}

