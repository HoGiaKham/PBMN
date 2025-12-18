// src/features/columns/dto/filter-column.dto.ts
import { Type } from "class-transformer";
import { IsBoolean, IsEnum, IsOptional, IsString } from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { ColumnFormat, DataSource } from "../../enums";

export class FilterColumnDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  key?: string;

  @IsOptional()
  @IsString()
  label?: string;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  enable?: boolean;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  enableWorkflow?: boolean;

  @IsOptional()
  @IsString()
  @Type(() => String)
  groupId?: string;

  @IsOptional()
  @IsEnum(ColumnFormat)
  format?: ColumnFormat;

  @IsOptional()
  @IsEnum(DataSource)
  source?: DataSource;
}

