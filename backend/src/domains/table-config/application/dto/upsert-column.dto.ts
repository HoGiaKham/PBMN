// src/features/columns/dto/upsert-column.dto.ts
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Min,
} from "class-validator";
import { ColumnFormat, DataSource } from "../../enums";
import { Type } from "class-transformer";

export class UpsertColumnDto {
  @IsString()
  @Length(1, 128)
  key!: string;

  @IsString()
  @Length(1, 160)
  label!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(ColumnFormat)
  format!: ColumnFormat;

  @IsEnum(DataSource, { each: true })
  @Type(() => String)
  sources!: DataSource[];

  @IsInt()
  @Min(40)
  defaultWidth!: number;

  @IsString()
  @Type(() => String)
  groupId!: string;

  @IsBoolean()
  @Type(() => Boolean)
  enable!: boolean;

  @IsBoolean()
  @Type(() => Boolean)
  enableWorkflow!: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  keys?: string[];
}

