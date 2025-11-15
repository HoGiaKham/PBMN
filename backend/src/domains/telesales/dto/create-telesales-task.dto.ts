import {
  IsString,
  IsOptional,
  IsObject,
  Length,
  IsUUID,
} from "class-validator";

export class CreateTelesalesTaskDto {
  @IsString()
  @Length(1, 20)
  phone: string; // Số điện thoại khách hàng

  @IsOptional()
  @IsString()
  customerName?: string; // Tên khách hàng

  @IsOptional()
  @IsUUID()
  customerId?: string; // Liên quan đến customer nếu là khách hàng cũ

  @IsUUID()
  userId: string; // User đảm nhận task

  @IsOptional()
  @IsUUID()
  groupUserId?: string; // Group user (nếu có)

  @IsOptional()
  @IsUUID()
  adsUserId?: string; // Nhân viên digital marketing ads (tính KPI)

  @IsOptional()
  @IsUUID()
  statusId?: string; // Trạng thái (nếu không có sẽ dùng status mặc định)

  /**
   * Metadata lưu thông tin linh hoạt (postId, pageId, adsId, etc.)
   */
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

