import {
  IsArray,
  IsBoolean,
  IsObject,
  IsOptional,
  IsString,
  Length,
} from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import { PhoneNumberVariants } from "src/common/helper/handle-phone-number.helper";
import { TelesalesTaskMetadata } from "../../domain/entities/telesales-task.entity";

export class UpdateTelesalesTaskDto {
  @IsOptional()
  @IsString()
  @Length(1, 20)
  phone?: string;

  @IsOptional()
  @IsArray()
  phones?: PhoneNumberVariants; // Array format: [{international, national, raw}, ...]

  @IsOptional()
  @IsString()
  customerName?: string;

  @IsOptional()
  @IsUUID7()
  customerId?: string | null;

  @IsOptional()
  @IsUUID7()
  assignedUserId?: string | null; // User được assign task

  @IsOptional()
  @IsUUID7()
  assignedByUserId?: string; // User assign task

  @IsOptional()
  @IsUUID7()
  groupUserId?: string | null;

  @IsOptional()
  @IsUUID7()
  flowId?: string | null;

  @IsOptional()
  @IsUUID7()
  adsUserId?: string | null;

  @IsOptional()
  @IsUUID7()
  statusId?: string;

  @IsOptional()
  @IsObject()
  metadata?: TelesalesTaskMetadata;

  @IsOptional()
  isOldCustomer?: boolean;

  @IsOptional()
  @IsBoolean()
  isPendingInteraction?: boolean;

  /**
   * Notes - có thể thêm note mới
   */
  @IsOptional()
  @IsArray()
  notes?: Array<{
    content: string;
    createdAt: string;
    createdBy: string;
  }>;
}
