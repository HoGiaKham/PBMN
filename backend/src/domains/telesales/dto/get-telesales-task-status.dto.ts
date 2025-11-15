import { IsOptional, IsBoolean } from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { Type } from "class-transformer";

export class GetTelesalesTaskStatusDto extends PaginatedQuery {
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean; // Filter theo trạng thái active
}

