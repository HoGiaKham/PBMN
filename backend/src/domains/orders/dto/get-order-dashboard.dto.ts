import { IsDateString, IsOptional } from "class-validator";

/**
 * DTO cho query dashboard
 * Có thể filter theo khoảng thời gian để lấy trend data
 */
export class GetOrderDashboardDto {
  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @IsOptional()
  @IsDateString()
  toDate?: string;
}

