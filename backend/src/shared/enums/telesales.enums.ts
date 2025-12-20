/**
 * Shared Enums for Telesales Module
 * Dùng chung cho cả Backend và Frontend
 */

/**
 * Trạng thái task của telesales
 */
export enum TelesalesTaskStatus {
  NEW_DATA = "new_data", // Dữ liệu mới
  FIRST_CALL = "first_call", // Gọi lần 1
  SECOND_CALL = "second_call", // Gọi lần 2
  CLOSED_ORDER = "closed_order", // Chốt đơn
  CANCELLED = "cancelled", // Đã hủy
  COMPLETED = "completed", // Hoàn thành
}

/**
 * Loại activity trong workflow
 */
export enum TelesalesActivityType {
  STATUS_TRANSITION = "status_transition", // Chuyển trạng thái
  NOTE_ADDED = "note_added", // Thêm ghi chú
  ASSIGNED = "assigned", // Gán task
  UPDATED = "updated", // Cập nhật thông tin
}

/**
 * Nguồn dữ liệu của task telesales
 */
export enum TelesalesTaskSourceType {
  FACEBOOK_PAGE = "facebook_page", // Từ Facebook Page
  FACEBOOK_POST = "facebook_post", // Từ Facebook Post
  LADI_PAGE = "ladi_page", // Từ Ladi Page
  HOTLINE = "hotline", // Từ Hotline
}

/**
 * Trạng thái phê duyệt cho TelesalesFlowData
 */
export enum ApproveStatus {
  PENDING = "pending", // Chưa duyệt
  WAITING_APPROVAL = "waiting_approval", // Chờ duyệt (đã gửi yêu cầu)
  APPROVED = "approved", // Đã duyệt
  REJECTED = "rejected", // Đã từ chối
}
