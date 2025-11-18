/**
 * Shared Enums for User Group Module
 * Dùng chung cho cả Backend và Frontend
 */

/**
 * Loại user group
 */
export enum UserGroupType {
  DIGITAL_MARKETING = "digital_marketing",
  SALE = "sale",
  CUSTOMER_SERVICE = "customer_service",
  HR = "hr",
  ADMIN = "admin",
  SUPPORT = "support",
  FINANCE = "finance",
  OPERATIONS = "operations",
  OTHER = "other",
}

/**
 * Vai trò của user trong group
 */
export enum UserGroupRole {
  LEAD = "lead", // Trưởng nhóm
  MEMBER = "member", // Thành viên
  MANAGER = "manager", // Quản lý
}

/**
 * Loại action trong log
 */
export enum UserGroupLogAction {
  CREATED = "created", // Tạo group
  UPDATED = "updated", // Cập nhật group
  MEMBER_ADDED = "member_added", // Thêm thành viên
  MEMBER_REMOVED = "member_removed", // Xóa thành viên
  MEMBER_UPDATED = "member_updated", // Cập nhật cấu hình thành viên
  PERMISSION_CHANGED = "permission_changed", // Thay đổi phân quyền
  DELETED = "deleted", // Xóa group
}
