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

export class CreateTelesalesTaskStatusDto {
  @IsOptional()
  @IsString()
  @Length(1, 50)
  code?: string; // Mã trạng thái (tự động generate từ label nếu không có)

  @IsString()
  @Length(1, 255)
  label: string; // Tên hiển thị (VD: "Dữ liệu mới", "Gọi lần 1") - dùng để generate code

  @IsOptional()
  @IsString()
  description?: string; // Mô tả trạng thái

  @IsOptional()
  @IsString()
  @Length(1, 100)
  action?: string; // Hành động (VD: "call", "close", "cancel")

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

