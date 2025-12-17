import {
  IsOptional,
  IsString,
  IsNumber,
  Min,
  IsBoolean,
  IsUUID,
} from "class-validator";
import { Type } from "class-transformer";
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
  @IsUUID()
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

