import {
  IsString,
  IsOptional,
  IsObject,
  Length,
  IsUUID,
  IsEnum,
  IsArray,
} from "class-validator";
import { TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";

export class CreateTelesalesTaskDto {
  @IsString()
  @Length(1, 20)
  phone: string; // Số điện thoại cuối cùng nhận được

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  phones?: string[]; // Danh sách tất cả số điện thoại đã nhận được

  @IsOptional()
  @IsString()
  customerName?: string; // Tên khách hàng

  @IsOptional()
  @IsUUID()
  customerId?: string; // Liên quan đến customer nếu là khách hàng cũ

  @IsUUID()
  assignedUserId: string; // User được assign task (người đảm nhận)

  @IsOptional()
  @IsUUID()
  assignedByUserId?: string; // User assign task (người giao việc)

  @IsOptional()
  @IsUUID()
  groupUserId?: string; // Group user (nếu có)

  @IsOptional()
  @IsUUID()
  adsUserId?: string; // Nhân viên digital marketing ads (tính KPI)

  @IsOptional()
  @IsUUID()
  statusId?: string; // Trạng thái (nếu không có sẽ dùng status mặc định)

  @IsOptional()
  @IsEnum(TelesalesTaskSourceType)
  sourceType?: TelesalesTaskSourceType; // Nguồn dữ liệu của task

  /**
   * Metadata lưu thông tin linh hoạt (postId, pageId, adsId, etc.)
   */
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}
