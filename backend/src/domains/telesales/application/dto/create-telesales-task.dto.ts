import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  Length,
} from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import { TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";
import { PhoneNumberVariants } from "src/common/helper/handle-phone-number.helper";

export class CreateTelesalesTaskDto {
  @IsString()
  @Length(1, 20)
  phone: string; // Số điện thoại cuối cùng nhận được

  @IsOptional()
  @IsArray()
  phones?: PhoneNumberVariants; // Danh sách số điện thoại theo từng định dạng: [{international, national, raw}, ...]

  @IsOptional()
  @IsString()
  customerName?: string; // Tên khách hàng

  @IsOptional()
  @IsUUID7()
  customerId?: string; // Liên quan đến customer nếu là khách hàng cũ

  @IsOptional()
  @IsUUID7()
  assignedUserId?: string | null; // User được assign task (người đảm nhận)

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
  @IsBoolean()
  isOldCustomer?: boolean; // Đánh dấu là khách hàng cũ nếu tìm thấy customer

  @IsOptional()
  @IsUUID7()
  statusId?: string; // Trạng thái (nếu không có sẽ dùng status mặc định)

  @IsOptional()
  @IsEnum(TelesalesTaskSourceType)
  sourceType?: TelesalesTaskSourceType; // Nguồn dữ liệu của task

  /**
   * Ghi chú ban đầu khi tạo task
   */
  @IsOptional()
  @IsString()
  @Length(1, 5000)
  note?: string;

  @IsOptional()
  @IsUUID7()
  channelId?: string; // Channel ID (cho facebook_page)

  @IsOptional()
  @IsString()
  providerId?: string; // Provider ID

  @IsOptional()
  @IsString()
  providerName?: string; // Provider name

  @IsOptional()
  @IsUUID7()
  sourceId?: string; // Source ID (cho hotline/ladi_page - id của TelesalesFlowDataEntity)
}
