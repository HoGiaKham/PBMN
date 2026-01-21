import { IsDateString, IsEnum, IsOptional, IsString, IsInt, Min } from "class-validator";

/**
 * Enum cho kiểu lọc thời gian
 */
export enum TaskPerformanceDateFilterType {
  STANDARD = 1, // Chuẩn chung
  DATA_SYSTEM_DATE = 2, // Ngày data về hệ thống
  SALE_CLOSE_DATE = 3, // Ngày sale chốt đơn
  SALE_RECEIVE_DATE = 4, // Ngày sale nhận data
  HH_ARGIZEN = 5, // Tính HH Argizen
}

/**
 * Enum cho kiểu doanh thu
 */
export enum TaskPerformanceRevenueType {
  TOTAL = 1, // Doanh thu tổng
  CANCELLED = 2, // Doanh thu hủy
  ACTUAL = 3, // Doanh thu thực
  PENDING_RECONCILIATION = 4, // Doanh thu chờ đối soát
  RETURNED = 5, // Doanh thu hoàn
}

/**
 * Request DTO cho báo cáo hiệu suất task
 * Sử dụng logic từ task-performance-simple.dto.ts làm chuẩn
 */
export class TaskPerformanceRequestDto {
  /**
   * Ngày bắt đầu (ISO string)
   */
  @IsDateString()
  fromDate: string;

  /**
   * Ngày kết thúc (ISO string)
   */
  @IsDateString()
  toDate: string;

  /**
   * Kiểu lọc thời gian (1-5)
   * 1: Chuẩn chung
   * 2: Ngày data về hệ thống
   * 3: Ngày sale chốt đơn
   * 4: Ngày sale nhận data
   * 5: Tính HH Argizen
   */
  @IsOptional()
  @IsEnum(TaskPerformanceDateFilterType)
  dateFilterType?: TaskPerformanceDateFilterType;

  /**
   * Trạng thái đơn hàng
   * null/undefined: Tất cả
   * "all_no_cancelled": Tất cả (Không hủy)
   * Các giá trị khác: OrderStatus enum
   */
  @IsOptional()
  @IsString()
  orderStatus?: string | null;

  /**
   * Kiểu doanh thu (1-5)
   * 1: Doanh thu tổng
   * 2: Doanh thu hủy
   * 3: Doanh thu thực
   * 4: Doanh thu chờ đối soát
   * 5: Doanh thu hoàn
   */
  @IsOptional()
  @IsEnum(TaskPerformanceRevenueType)
  revenueType?: TaskPerformanceRevenueType;

  /**
   * ID của flow (sản phẩm)
   */
  @IsOptional()
  @IsString()
  flowId?: string | null;

  @IsOptional()
  @IsString()
  groupId?: string;

  @IsOptional()
  @IsString()
  userId?: string;

  /**
   * Giới hạn số dòng
   */
  @IsOptional()
  @IsInt()
  @Min(1)
  limit?: number;
}

/**
 * DTO cho thống kê của một user - các field trực tiếp từ raw query
 */
export class TaskPerformanceUserDto {
  /**
   * ID của user (assignedUserId)
   */
  assignedUserId: string | null;

  /**
   * Tên đầy đủ của user
   */
  fullName: string | null;

  /**
   * Loại group mà user tham gia (join bởi dấu phẩy, ví dụ: "digital_marketing,sale")
   */
  groupType: string | null;

  /**
   * Số contact khách hàng mới
   */
  newContact: number;

  /**
   * Số đơn chốt khách hàng mới
   */
  newOrder: number;

  /**
   * Tỉ lệ chốt đơn khách hàng mới (%)
   */
  newClosingRate: number;

  /**
   * Số contact khách hàng cũ (đã trừ followup)
   */
  oldContact: number;

  /**
   * Số đơn chốt khách hàng cũ
   */
  oldOrder: number;

  /**
   * Tỉ lệ chốt đơn khách hàng cũ (%)
   */
  oldClosingRate: number;

  /**
   * Tổng doanh thu
   */
  totalRevenue: number;

  /**
   * Doanh thu khách hàng mới
   */
  newRevenue: number;

  /**
   * Doanh thu khách hàng cũ
   */
  oldRevenue: number;

  /**
   * Tổng số sản phẩm
   */
  totalProductQuantity: number;

  /**
   * Số sản phẩm khách hàng mới
   */
  newProductQuantity: number;

  /**
   * Số sản phẩm khách hàng cũ
   */
  oldProductQuantity: number;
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
  data: TaskPerformanceUserDto[];

  /**
   * Dữ liệu tổng hợp (luôn là dòng đầu tiên trong query result với sort_key = 0)
   */
  totalData: TaskPerformanceUserDto | null;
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
 * Response DTO cho báo cáo hiệu suất task marketing (theo group)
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
   * Danh sách thống kê theo từng group
   */
  groups: TaskPerformanceGroupDto[];
}

// ============================================
// Backward compatibility aliases
// ============================================
// Giữ lại các DTO cũ để không break code hiện tại

// ============================================
// Backward compatibility aliases
// ============================================
/**
 * @deprecated Sử dụng TaskPerformanceRequestDto thay thế
 */
export class TaskPerformanceSimpleRequestDto extends TaskPerformanceRequestDto {}

/**
 * @deprecated Sử dụng TaskPerformanceUserDto thay thế
 */
export class TaskPerformanceSimpleUserDto extends TaskPerformanceUserDto {}

/**
 * @deprecated Sử dụng TaskPerformanceResponseDto thay thế
 */
export class TaskPerformanceSimpleResponseDto extends TaskPerformanceResponseDto {}

// ============================================
// Legacy DTOs for backward compatibility
// ============================================
/**
 * @deprecated Legacy DTO - không còn được sử dụng trong code mới
 */
export class NewCustomerStatsDto {
  contact: number;
  closedOrders: number;
  closingRate: number;
  productCount: number;
  revenue: number;
  averageOrderValue: number;
}

/**
 * @deprecated Legacy DTO - không còn được sử dụng trong code mới
 */
export class OldCustomerStatsDto {
  contact: number;
  closedOrders: number;
  revenue: number;
  averageOrderValue: number;
  closingRate: number;
}

/**
 * @deprecated Legacy DTO - không còn được sử dụng trong code mới
 */
export class TotalRevenueStatsDto {
  closingRate: number;
  revenue: number;
  averageOrderValue: number;
}
