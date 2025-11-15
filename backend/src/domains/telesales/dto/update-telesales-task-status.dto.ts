import {
  IsString,
  IsOptional,
  IsObject,
  IsBoolean,
  IsInt,
  Length,
  Min,
} from "class-validator";
import { Type } from "class-transformer";

export class UpdateTelesalesTaskStatusDto {
  @IsOptional()
  @IsString()
  @Length(1, 50)
  code?: string; // Mã trạng thái

  @IsOptional()
  @IsString()
  @Length(1, 255)
  label?: string; // Tên hiển thị

  @IsOptional()
  @IsString()
  description?: string; // Mô tả trạng thái

  @IsOptional()
  @IsString()
  @Length(1, 100)
  action?: string; // Hành động

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  orderIndex?: number; // Thứ tự hiển thị

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean; // Có kích hoạt hay không

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>; // Metadata bổ sung
}

