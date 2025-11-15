import {
  IsString,
  IsOptional,
  IsBoolean,
  IsInt,
  IsUUID,
  Length,
  Min,
} from "class-validator";
import { Type } from "class-transformer";

export class CreateTelesalesTaskActivityDto {
  @IsUUID()
  fromStatusId: string; // Trạng thái hiện tại

  @IsUUID()
  toStatusId: string; // Trạng thái có thể chuyển đến

  @IsOptional()
  @IsString()
  @Length(1, 255)
  label?: string; // Nhãn hiển thị cho nút chuyển trạng thái (VD: "Gọi lần 1", "Chốt đơn")

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  orderIndex?: number; // Thứ tự hiển thị

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean; // Có kích hoạt hay không
}

