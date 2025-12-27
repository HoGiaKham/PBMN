/**
 * Thống kê khách hàng mới
 */
export interface NewCustomerStats {
  /** Số lượng contact - tổng số telesales_task được assign cho user */
  contact: number
  /** Số đơn chốt - số lượng telesales_task có orderId */
  closedOrders: number
  /** Tỉ lệ chốt đơn (%) - (closedOrders / contact) * 100 */
  closingRate: number
  /** Số sản phẩm - tổng số order_items trong các order */
  productCount: number
  /** Doanh số - tổng totalAmount từ các order */
  revenue: number
  /** Giá trị đơn - revenue / closedOrders */
  averageOrderValue: number
}

/**
 * Thống kê khách hàng cũ
 */
export interface OldCustomerStats {
  /** Số lượng contact - tổng số telesales_task được assign cho user */
  contact: number
  /** Số đơn chốt - số lượng telesales_task có orderId */
  closedOrders: number
  /** Doanh số - tổng totalAmount từ các order */
  revenue: number
  /** Giá trị đơn - revenue / closedOrders */
  averageOrderValue: number
  /** Tỉ lệ chốt đơn (%) - (closedOrders / contact) * 100 */
  closingRate: number
}

/**
 * Thống kê tổng doanh số
 */
export interface TotalRevenueStats {
  /** Tỉ lệ chốt đơn tổng (%) */
  closingRate: number
  /** Doanh số tổng */
  revenue: number
  /** Giá trị đơn trung bình */
  averageOrderValue: number
}

/**
 * Thống kê của một user
 */
export interface TaskPerformanceUser {
  /** ID của user */
  userId: string
  /** Tên đầy đủ của user */
  fullName: string
  /** Thống kê khách hàng mới */
  newCustomer: NewCustomerStats
  /** Thống kê khách hàng cũ */
  oldCustomer: OldCustomerStats
  /** Thống kê tổng doanh số */
  totalRevenue: TotalRevenueStats
}

/**
 * Request cho báo cáo hiệu suất task
 */
export interface TaskPerformanceRequest {
  /** Ngày bắt đầu (ISO string) */
  fromDate: string
  /** Ngày kết thúc (ISO string) */
  toDate: string
}

/**
 * Thống kê của một group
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
 * Response cho báo cáo hiệu suất task
 */
export interface TaskPerformanceResponse {
  /** Khoảng thời gian báo cáo */
  range: {
    fromDate: string
    toDate: string
  }
  /** Danh sách thống kê theo từng group */
  groups: TaskPerformanceGroup[]
}

