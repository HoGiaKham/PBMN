import { IsBoolean, IsOptional, IsString } from "class-validator";
import { Type } from "class-transformer";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";

export class FindAddressQueryDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  includeMappings?: boolean;
}

