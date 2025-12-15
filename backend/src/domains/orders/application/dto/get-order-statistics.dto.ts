import { IsOptional, IsString } from "class-validator";

/**
 * DTO cho query statistics
 * Chỉ có search filter, không có pagination
 * Statistics sẽ tính tổng tất cả đơn hàng thỏa mãn filter
 */
export class GetOrderStatisticsDto {
  @IsOptional()
  @IsString()
  search?: string; // Deprecated: giữ lại để backward compatibility

  @IsOptional()
  @IsString()
  customerSearch?: string; // Tìm kiếm theo tên khách hàng hoặc số điện thoại

  @IsOptional()
  @IsString()
  orderSearch?: string; // Tìm kiếm theo mã đơn hàng, mã đơn ngoài, hoặc người tạo đơn

  @IsOptional()
  @IsString()
  shipmentSearch?: string; // Tìm kiếm theo mã vận đơn
}
