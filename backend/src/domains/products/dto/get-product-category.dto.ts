import { IsOptional, IsString } from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";

export class GetProductCategoryDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  search?: string;
}

