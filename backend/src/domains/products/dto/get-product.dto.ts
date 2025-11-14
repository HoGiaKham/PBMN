import { IsOptional, IsString, IsNumber, Min } from "class-validator";
import { Type } from "class-transformer";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";

export class GetProductDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  categoryId?: string;

  @IsOptional()
  @IsString()
  search?: string;
}

