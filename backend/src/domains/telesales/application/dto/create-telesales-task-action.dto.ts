import {
  IsBoolean,
  IsObject,
  IsOptional,
  IsString,
  Length,
} from "class-validator";

export class CreateTelesalesTaskActionDto {
  @IsOptional()
  @IsString()
  @Length(1, 100)
  code?: string; // Mã hành động (tự động generate từ label nếu không có)

  @IsString()
  @Length(1, 255)
  label: string; // Tên hiển thị (VD: "Gọi lại", "Gửi email") - dùng để generate code

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

