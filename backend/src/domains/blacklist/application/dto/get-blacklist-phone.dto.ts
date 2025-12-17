import {
  IsOptional,
  IsString,
  IsNumber,
  Min,
} from "class-validator";
import { Type } from "class-transformer";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";

export class GetBlacklistPhoneDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  override page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  override limit: number = 20;
}

