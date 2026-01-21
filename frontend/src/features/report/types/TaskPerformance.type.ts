/**
 * Thống kê của một user - các field trực tiếp từ backend
 */
export interface TaskPerformanceUser {
  /** ID của user (assignedUserId) */
  assignedUserId: string
  /** Tên đầy đủ của user */
  fullName: string
  /** Số contact khách hàng mới */
  newContact: number
  /** Số đơn chốt khách hàng mới */
  newOrder: number
  /** Tỉ lệ chốt đơn khách hàng mới (%) */
  newClosingRate: number
  /** Số contact khách hàng cũ (đã trừ followup) */
  oldContact: number
  /** Số đơn chốt khách hàng cũ */
  oldOrder: number
  /** Tỉ lệ chốt đơn khách hàng cũ (%) */
  oldClosingRate: number
  /** Tổng doanh thu */
  totalRevenue: number
  /** Doanh thu khách hàng mới */
  newRevenue: number
  /** Doanh thu khách hàng cũ */
  oldRevenue: number
  /** Tổng số sản phẩm */
  totalProductQuantity: number
  /** Số sản phẩm khách hàng mới */
  newProductQuantity: number
  /** Số sản phẩm khách hàng cũ */
  oldProductQuantity: number
}

import type {
  TaskPerformanceDateFilterType,
  TaskPerformanceRevenueType,
} from "../enums/task-performance-filter.enum"

/**
 * Request cho báo cáo hiệu suất task
 */
export interface TaskPerformanceRequest {
  /** Ngày bắt đầu (ISO string) */
  fromDate: string
  /** Ngày kết thúc (ISO string) */
  toDate: string
  /** Kiểu lọc thời gian (1-5) */
  dateFilterType?: TaskPerformanceDateFilterType
  /** Trạng thái đơn hàng (null: Tất cả, "all_no_cancelled": Tất cả không hủy, hoặc OrderStatus) */
  orderStatus?: string | null
  /** Kiểu doanh thu (1-5) */
  revenueType?: TaskPerformanceRevenueType
  /** ID của flow (sản phẩm) */
  flowId?: string | null
  /** Giới hạn số dòng */
  limit?: number
}

/**
 * Response cho báo cáo hiệu suất task
 */
export interface TaskPerformanceResponse {
  /** Khoảng thời gian báo cáo */
  range: {
    fromDate: string
    toDate: string
  }
  /** Danh sách thống kê theo từng user */
  users: TaskPerformanceUser[]
}

/**
 * DTO cho thống kê của một group
 */
export interface TaskPerformanceGroup {
  /** ID của group */
  groupId: string
  /** Tên của group */
  groupName: string
  /** Danh sách thống kê theo từng user trong group */
  users: TaskPerformanceUser[]
}

/**
 * Response cho báo cáo hiệu suất task marketing (theo group)
 */
export interface TaskMarketingPerformanceResponse {
  /** Khoảng thời gian báo cáo */
  range: {
    fromDate: string
    toDate: string
  }
  /** Danh sách thống kê theo từng group */
  groups: TaskPerformanceGroup[]
}
