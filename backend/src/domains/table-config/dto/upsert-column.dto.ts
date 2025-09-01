// src/features/columns/dto/upsert-column.dto.ts
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Min,
} from "class-validator";
import { ColumnFormat, DataSource } from "../enums";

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

  @IsEnum(DataSource)
  source!: DataSource;

  @IsInt()
  @Min(40)
  defaultWidth!: number;

  @IsInt()
  groupId!: number;
}
