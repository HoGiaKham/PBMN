import { Type } from "class-transformer";
import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";

export class GetLadiPageDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  @IsUUID7()
  flowId?: string;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  approved?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  needApprove?: boolean;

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
