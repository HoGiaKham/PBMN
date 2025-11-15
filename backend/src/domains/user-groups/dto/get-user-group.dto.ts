import { IsOptional, IsString, IsBoolean } from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { Type } from "class-transformer";

export class GetUserGroupDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  type?: string; // Filter theo loại group

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean; // Filter theo trạng thái active

  @IsOptional()
  @IsString()
  search?: string; // Search theo tên hoặc mô tả
}

