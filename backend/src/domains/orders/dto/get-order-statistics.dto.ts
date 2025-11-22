import { IsOptional, IsString } from "class-validator";

/**
 * DTO cho query statistics
 * Chỉ có search filter, không có pagination
 * Statistics sẽ tính tổng tất cả đơn hàng thỏa mãn filter
 */
export class GetOrderStatisticsDto {
  @IsOptional()
  @IsString()
  search?: string;
}

