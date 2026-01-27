import { IsOptional, IsString, IsBoolean } from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { Type } from "class-transformer";

export class GetEmployeeDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  search?: string; // Search theo mã, tên, email, hoặc số điện thoại

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean; // Filter theo trạng thái active
}
