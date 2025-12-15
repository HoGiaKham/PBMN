import { TelesalesTaskMetadata } from "src/domains/telesales/domain/entities/telesales-task.entity";
import { TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";
import { PhoneNumberVariants } from "src/common/helper/handle-phone-number.helper";

/**
 * Job interface cho Telesale Queue
 * Cấu trúc gần với TelesalesTaskEntity để dễ dàng map sang DTO
 */
export interface TelesaleTaskJob {
  webhookLogId?: string; // Webhook log ID để tracking
  // Thông tin từ Facebook message (bắt buộc)
  // channelId, providerId, providerName, text, conversationId, senderName, psid đã có trong metadata
  allPhoneNumbers: PhoneNumberVariants; // Tất cả số điện thoại (cả mới và cũ) với đầy đủ định dạng (international, national, raw)
  newPhoneNumbers: PhoneNumberVariants; // Chỉ số điện thoại mới với đầy đủ định dạng (international, national, raw)

  // Thông tin task (bắt buộc)
  sourceType: TelesalesTaskSourceType; // Nguồn dữ liệu của task

  // Metadata với type cụ thể thay vì Record<string, any>
  // messageId (mid), psid phải có trong metadata
  metadata: TelesalesTaskMetadata; // Metadata lưu thông tin linh hoạt (messageId, conversationId, channelId, psid, etc.)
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

/**
 * Job interface cho Update Task by Order
 * Được enqueue khi có order được tạo/cập nhật và cần update task telesale
 */
export interface TelesaleTaskUpdateByOrderJob {
  orderId: string; // ID của order cần update task telesale
}

/**
 * Job interface cho Conversion Order
 * Được enqueue khi order được confirm và cần gửi conversion event lên Facebook
 */
export interface TelesaleTaskConversionOrderJob {
  orderId: string; // ID của order cần xử lý conversion
}
