import { TelesalesTaskMessageMetadata } from "src/domains/telesales/entities/telesales-task.entity";
import { TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";
import { PhoneNumberVariants } from "src/shared/types/phone-number-variants.type";

/**
 * Job interface cho Telesale Queue
 * Cấu trúc gần với TelesalesTaskEntity để dễ dàng map sang DTO
 */
export interface TelesaleTaskJob {
  // Thông tin từ Facebook message (bắt buộc)
  // channelId, providerId, providerName, text, conversationId, senderName, psid đã có trong metadata
  allPhoneNumbers: PhoneNumberVariants; // Tất cả số điện thoại (cả mới và cũ) với đầy đủ định dạng (international, national, raw)
  newPhoneNumbers: PhoneNumberVariants; // Chỉ số điện thoại mới với đầy đủ định dạng (international, national, raw)

  // Thông tin task (bắt buộc)
  sourceType: TelesalesTaskSourceType; // Nguồn dữ liệu của task

  // Metadata với type cụ thể thay vì Record<string, any>
  // messageId (mid), psid phải có trong metadata
  metadata: TelesalesTaskMessageMetadata; // Metadata lưu thông tin linh hoạt (messageId, conversationId, channelId, psid, etc.)
}

/**
 * Job interface cho Scheduled Action
 * Được enqueue sau khi task chuyển trạng thái và có scheduled actions trong activity metadata
 */
export interface TelesaleScheduledActionJob {
  taskId: string;
  activityId: string;
  actionId: string; // ID của scheduled action trong metadata
  fromStatusId: string; // Trạng thái khi schedule (để check unchanged)
  targetStatusId: string; // Trạng thái mục tiêu cần chuyển đến
  userId?: string; // ID của user thực hiện scheduled action
}
