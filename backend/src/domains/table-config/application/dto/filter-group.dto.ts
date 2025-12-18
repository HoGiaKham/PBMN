// src/features/columns/dto/filter-group.dto.ts
import { IsInt, IsOptional, IsPositive, IsString, Min } from "class-validator";
import { Type } from "class-transformer";

export class FilterGroupDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @Type(() => Number)
  @IsPositive()
  limit = 50;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;
}

