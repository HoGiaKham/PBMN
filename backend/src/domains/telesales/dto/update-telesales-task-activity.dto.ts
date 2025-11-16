import {
  IsString,
  IsOptional,
  IsBoolean,
  IsInt,
  IsUUID,
  IsObject,
  Length,
  Min,
} from "class-validator";
import { Type } from "class-transformer";

export class UpdateTelesalesTaskActivityDto {
  @IsOptional()
  @IsUUID()
  fromStatusId?: string; // Trạng thái hiện tại

  @IsOptional()
  @IsUUID()
  toStatusId?: string; // Trạng thái có thể chuyển đến

  @IsOptional()
  @IsString()
  @Length(1, 255)
  label?: string; // Nhãn hiển thị cho nút chuyển trạng thái

  @IsOptional()
  @IsString()
  @Length(1, 100)
  action?: string; // Hành động (VD: "call", "close", "cancel", "schedule")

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
  metadata?: Record<string, any>; // Metadata bổ sung cho action (cấu hình xử lý dữ liệu phức tạp)
}

