/**
 * Enum cho kiểu lọc thời gian
 * Tập trung tại đây để dễ dàng chỉnh sửa label
 */
export enum TaskPerformanceDateFilterType {
  STANDARD = 1, // Chuẩn chung
  DATA_SYSTEM_DATE = 2, // Ngày data về hệ thống
  SALE_CLOSE_DATE = 3, // Ngày sale chốt đơn
  SALE_RECEIVE_DATE = 4, // Ngày sale nhận data
  HH_ARGIZEN = 5, // Tính HH Argizen
}

/**
 * Mapping label cho DateFilterType
 * Tập trung tại đây để dễ dàng chỉnh sửa
 */
export const DATE_FILTER_TYPE_LABELS: Record<TaskPerformanceDateFilterType, string> = {
  [TaskPerformanceDateFilterType.STANDARD]: "Chuẩn chung",
  [TaskPerformanceDateFilterType.DATA_SYSTEM_DATE]: "Ngày data về hệ thống",
  [TaskPerformanceDateFilterType.SALE_CLOSE_DATE]: "Ngày sale chốt đơn",
  [TaskPerformanceDateFilterType.SALE_RECEIVE_DATE]: "Ngày sale nhận data",
  [TaskPerformanceDateFilterType.HH_ARGIZEN]: "Tính HH Argizen",
}

/**
 * Enum cho kiểu doanh thu
 * Tập trung tại đây để dễ dàng chỉnh sửa label
 */
export enum TaskPerformanceRevenueType {
  TOTAL = 1, // Doanh thu tổng
  CANCELLED = 2, // Doanh thu hủy
  ACTUAL = 3, // Doanh thu thực
  PENDING_RECONCILIATION = 4, // Doanh thu chờ đối soát
  RETURNED = 5, // Doanh thu hoàn
}

/**
 * Mapping label cho RevenueType
 * Tập trung tại đây để dễ dàng chỉnh sửa
 */
export const REVENUE_TYPE_LABELS: Record<TaskPerformanceRevenueType, string> = {
  [TaskPerformanceRevenueType.TOTAL]: "Doanh thu tổng",
  [TaskPerformanceRevenueType.CANCELLED]: "Doanh thu hủy",
  [TaskPerformanceRevenueType.ACTUAL]: "Doanh thu thực",
  [TaskPerformanceRevenueType.PENDING_RECONCILIATION]: "Doanh thu chờ đối soát",
  [TaskPerformanceRevenueType.RETURNED]: "Doanh thu hoàn",
}

/**
 * Options cho DateFilterType dropdown
 */
export const DATE_FILTER_TYPE_OPTIONS = Object.values(TaskPerformanceDateFilterType)
  .filter((v) => typeof v === "number")
  .map((value) => ({
    value: value as TaskPerformanceDateFilterType,
    label: DATE_FILTER_TYPE_LABELS[value as TaskPerformanceDateFilterType],
  }))

/**
 * Options cho RevenueType dropdown
 */
export const REVENUE_TYPE_OPTIONS = Object.values(TaskPerformanceRevenueType)
  .filter((v) => typeof v === "number")
  .map((value) => ({
    value: value as TaskPerformanceRevenueType,
    label: REVENUE_TYPE_LABELS[value as TaskPerformanceRevenueType],
  }))

/**
 * Options cho limit dropdown
 */
export const LIMIT_OPTIONS = [
  { value: 20, label: "20" },
  { value: 50, label: "50" },
  { value: 100, label: "100" },
  { value: 200, label: "200" },
]
