import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { IsBoolean, IsOptional } from "class-validator";
import { Type } from "class-transformer";

export class GetTelesalesTaskActivityDto extends PaginatedQuery {
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean;
}

