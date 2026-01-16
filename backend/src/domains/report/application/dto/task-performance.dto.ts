import { IsDateString } from "class-validator";

/**
 * Request DTO cho báo cáo hiệu suất task
 */
export class TaskPerformanceRequestDto {
  /**
   * Ngày bắt đầu (ISO string)
   * Filter theo createdAt của telesales_task
   */
  @IsDateString()
  fromDate: string;

  /**
   * Ngày kết thúc (ISO string)
   * Filter theo createdAt của telesales_task
   */
  @IsDateString()
  toDate: string;
}

/**
 * DTO cho thống kê khách hàng mới
 * Mặc định tất cả field = 0 (chưa implement phân loại khách mới/cũ)
 */
export class NewCustomerStatsDto {
  /**
   * Số lượng contact - tổng số telesales_task được assign cho user
   */
  contact: number;

  /**
   * Số đơn chốt - số lượng telesales_task có orderId (đã tạo đơn hàng)
   */
  closedOrders: number;

  /**
   * Tỉ lệ chốt đơn (%) - (closedOrders / contact) * 100
   */
  closingRate: number;

  /**
   * Số sản phẩm - tổng số order_items trong các order của telesales_task
   */
  productCount: number;

  /**
   * Doanh số - tổng totalAmount từ các order của telesales_task
   */
  revenue: number;

  /**
   * Giá trị đơn - revenue / closedOrders (trung bình giá trị mỗi đơn)
   */
  averageOrderValue: number;
}

/**
 * DTO cho thống kê khách hàng cũ
 */
export class OldCustomerStatsDto {
  /**
   * Số lượng contact - tổng số telesales_task được assign cho user
   */
  contact: number;

  /**
   * Số đơn chốt - số lượng orders với assigned_user_id và is_old_customer = true
   */
  closedOrders: number;

  /**
   * Doanh số - tổng totalAmount từ các orders với is_old_customer = true
   */
  revenue: number;

  /**
   * Giá trị đơn - revenue / closedOrders (trung bình giá trị mỗi đơn)
   */
  averageOrderValue: number;

  /**
   * Tỉ lệ chốt đơn (%) - (closedOrders / contact) * 100
   */
  closingRate: number;
}

/**
 * DTO cho thống kê tổng doanh số
 * Chỉ có 3 field: tỉ lệ chốt, doanh số, giá trị đơn
 */
export class TotalRevenueStatsDto {
  /**
   * Tỉ lệ chốt đơn tổng (%) - (tổng closedOrders / tổng contact) * 100
   */
  closingRate: number;

  /**
   * Doanh số tổng - tổng revenue từ khách mới + khách cũ
   */
  revenue: number;

  /**
   * Giá trị đơn trung bình - tổng revenue / tổng closedOrders
   */
  averageOrderValue: number;
}

/**
 * DTO cho thống kê của một user
 */
export class TaskPerformanceUserDto {
  /**
   * ID của user (assignedUserId)
   */
  userId: string;

  /**
   * Tên đầy đủ của user
   */
  fullName: string;

  /**
   * Thống kê khách hàng mới
   */
  newCustomer: NewCustomerStatsDto;

  /**
   * Thống kê khách hàng cũ
   */
  oldCustomer: OldCustomerStatsDto;

  /**
   * Thống kê tổng doanh số
   */
  totalRevenue: TotalRevenueStatsDto;
}

/**
 * DTO cho thống kê của một group
 */
export class TaskPerformanceGroupDto {
  /**
   * ID của group
   */
  groupId: string;

  /**
   * Tên của group
   */
  groupName: string;

  /**
   * Danh sách thống kê theo từng user trong group
   */
  users: TaskPerformanceUserDto[];
}

/**
 * Response DTO cho báo cáo hiệu suất task
 */
export class TaskPerformanceResponseDto {
  /**
   * Khoảng thời gian báo cáo
   */
  range: {
    fromDate: string;
    toDate: string;
  };

  /**
   * Danh sách thống kê theo từng user
   */
  users: TaskPerformanceUserDto[];
}


/**
 * Response DTO cho báo cáo hiệu suất task
 */
export class TaskMarketingPerformanceResponseDto {
  /**
   * Khoảng thời gian báo cáo
   */
  range: {
    fromDate: string;
    toDate: string;
  };

  /**
   * Danh sách thống kê theo từng user
   */
  groups: TaskPerformanceGroupDto[];
}

