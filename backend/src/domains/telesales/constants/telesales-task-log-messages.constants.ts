/**
 * Constants cho các message log của Telesales Task
 * Quản lý tập trung tất cả các message để dễ maintain và thống nhất
 */

export enum TelesalesTaskLogMessage {
  // ============================================
  // TẠO TASK
  // ============================================
  /** Task được tạo */
  TASK_CREATED = "Task được tạo",
  
  /** Task được tạo với ghi chú */
  TASK_CREATED_WITH_NOTE = "Task được tạo với ghi chú: {note}",

  // ============================================
  // CẬP NHẬT TASK
  // ============================================
  /** Task được cập nhật */
  TASK_UPDATED = "Task được cập nhật",
  
  /** Cập nhật người đảm nhận */
  ASSIGNEE_UPDATED = "Cập nhật người đảm nhận",
  
  /** Cập nhật nhóm đảm nhận */
  GROUP_UPDATED = "Cập nhật nhóm đảm nhận",
  
  /** Cập nhật người đảm nhận và nhóm */
  ASSIGNEE_AND_GROUP_UPDATED = "Cập nhật người đảm nhận và nhóm",
  
  /** Cập nhật thông tin khách hàng */
  CUSTOMER_INFO_UPDATED = "Cập nhật thông tin khách hàng",
  
  /** Cập nhật số điện thoại */
  PHONE_UPDATED = "Cập nhật số điện thoại",
  
  /** Cập nhật metadata */
  METADATA_UPDATED = "Cập nhật metadata",

  // ============================================
  // CẬP NHẬT TRẠNG THÁI
  // ============================================
  /** Chuyển trạng thái */
  STATUS_TRANSITION = "Chuyển trạng thái từ {fromStatus} sang {toStatus}",
  
  /** Thực hiện hành động để chuyển trạng thái */
  ACTION_EXECUTED = "Thực hiện hành động {actionLabel} để chuyển trạng thái",
  
  /** Thực hiện hành động với mô tả */
  ACTION_EXECUTED_WITH_DESCRIPTION = "Thực hiện hành động {actionLabel} để chuyển trạng thái: {description}",

  // ============================================
  // SCHEDULED ACTION
  // ============================================
  /** Scheduled action được thực thi ngay lập tức */
  SCHEDULED_ACTION_EXECUTED = "Scheduled action được thực thi ngay lập tức",
  
  /** Scheduled action được thực thi với thông tin chi tiết */
  SCHEDULED_ACTION_EXECUTED_DETAIL = "Scheduled action '{actionId}' được thực thi ngay lập tức, chuyển từ {fromStatus} sang {toStatus}",
  
  /** Tự động chuyển trạng thái sau delay (scheduled action) */
  SCHEDULED_ACTION_AUTO_TRANSITION = "Tự động chuyển trạng thái sau {delaySeconds}s (scheduled action)",

  // ============================================
  // NOTE
  // ============================================
  /** Thêm ghi chú */
  NOTE_ADDED = "Thêm note: {note}",
  
  /** Cập nhật ghi chú */
  NOTE_UPDATED = "Cập nhật note: {note}",
  
  /** Xóa ghi chú */
  NOTE_DELETED = "Xóa note",

  // ============================================
  // ASSIGNMENT
  // ============================================
  /** Task được gán cho user */
  TASK_ASSIGNED = "Task được gán cho {userName}",
  
  /** Task được gán lại cho user khác */
  TASK_REASSIGNED = "Task được gán lại từ {oldUserName} sang {newUserName}",
}

/**
 * Helper function để format message với các tham số
 */
export function formatLogMessage(
  message: TelesalesTaskLogMessage,
  params?: Record<string, string | number | null | undefined>,
): string {
  let formattedMessage: string = message;

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      const placeholder = `{${key}}`;
      const valueStr = value?.toString() || "";
      formattedMessage = formattedMessage.replace(placeholder, valueStr);
    });
  }

  return formattedMessage;
}

