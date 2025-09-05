// src/features/columns/dto/filter-column.dto.ts
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  Min,
} from "class-validator";
import { Type } from "class-transformer";
import { ColumnFormat, DataSource } from "../enums";

export class FilterColumnDto {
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
  @Type(() => Number)
  @IsInt()
  groupId?: number;

  @IsOptional()
  @IsEnum(ColumnFormat)
  format?: ColumnFormat;

  @IsOptional()
  @IsEnum(DataSource)
  source?: DataSource;

  @IsOptional()
  @Type(() => Number)
  @IsPositive()
  limit = 20;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;
}
