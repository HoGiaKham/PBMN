import { IsOptional, IsString, IsBoolean } from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { Type } from "class-transformer";

export class GetEmployeeFlowCommissionDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  employeeId?: string; // Filter theo employee

  @IsOptional()
  @IsString()
  flowId?: string; // Filter theo flow

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean; // Filter theo trạng thái active
}
