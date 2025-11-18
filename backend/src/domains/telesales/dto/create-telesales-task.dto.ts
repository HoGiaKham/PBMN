import {
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  Length
} from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import { TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";
import { PhoneNumberVariants } from "src/shared/types/phone-number-variants.type";
import { TelesalesTaskMessageMetadata } from "../entities/telesales-task.entity";

export class CreateTelesalesTaskDto {
  @IsString()
  @Length(1, 20)
  phone: string; // Số điện thoại cuối cùng nhận được

  @IsOptional()
  @IsObject()
  phones?: PhoneNumberVariants; // Danh sách số điện thoại theo từng định dạng

  @IsOptional()
  @IsString()
  customerName?: string; // Tên khách hàng

  @IsOptional()
  @IsUUID7()
  customerId?: string; // Liên quan đến customer nếu là khách hàng cũ

  @IsUUID7()
  assignedUserId: string; // User được assign task (người đảm nhận)

  @IsOptional()
  @IsUUID7()
  assignedByUserId?: string; // User assign task (người giao việc)

  @IsOptional()
  @IsUUID7()
  groupUserId?: string; // Group user (nếu có)

  @IsOptional()
  @IsUUID7()
  adsUserId?: string; // Nhân viên digital marketing ads (tính KPI)

  @IsOptional()
  @IsUUID7()
  statusId?: string; // Trạng thái (nếu không có sẽ dùng status mặc định)

  @IsOptional()
  @IsEnum(TelesalesTaskSourceType)
  sourceType?: TelesalesTaskSourceType; // Nguồn dữ liệu của task

  /**
   * Metadata lưu thông tin linh hoạt (postId, pageId, adsId, etc.)
   */
  @IsOptional()
  @IsObject()
  metadata?: TelesalesTaskMessageMetadata;
}
