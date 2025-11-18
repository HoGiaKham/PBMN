import { IsEnum, IsOptional, IsString } from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";

export class SearchTelesalesTaskDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  phone?: string; // Search theo số điện thoại

  @IsOptional()
  @IsString()
  customerName?: string; // Search theo tên khách hàng

  @IsOptional()
  @IsString()
  status?: string; // Search theo trạng thái (code hoặc statusId)

  @IsOptional()
  @IsUUID7()
  statusId?: string; // Search theo statusId

  @IsOptional()
  @IsUUID7()
  assignedUserId?: string; // Search theo user được assign

  @IsOptional()
  @IsUUID7()
  adsUserId?: string; // Search theo nhân viên digital marketing ads

  @IsOptional()
  @IsEnum(TelesalesTaskSourceType)
  sourceType?: TelesalesTaskSourceType; // Search theo nguồn dữ liệu

  @IsOptional()
  @IsString()
  search?: string; // General search (phone, customerName, metadata)
}
