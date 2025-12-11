import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  Length,
} from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import { TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";
import { PhoneNumberVariants } from "src/common/helper/handle-phone-number.helper";
import { TelesalesTaskMetadata } from "../../domain/entities/telesales-task.entity";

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
  flowId?: string | null; // Flow assignment ID mà task này thuộc về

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
   * Metadata lưu thông tin linh hoạt (postId, pageId, adsId, etc.)
   */
  @IsOptional()
  @IsObject()
  metadata?: TelesalesTaskMetadata;

  /**
   * Ghi chú ban đầu khi tạo task
   */
  @IsOptional()
  @IsString()
  @Length(1, 5000)
  note?: string;

  @IsOptional()
  @IsUUID7()
  channelId?: string;

  @IsOptional()
  @IsString()
  providerId?: string;

  @IsOptional()
  @IsString()
  providerName?: string;
}
