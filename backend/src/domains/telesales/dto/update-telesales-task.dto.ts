import {
  IsString,
  IsOptional,
  IsObject,
  Length,
  IsUUID,
  IsArray,
} from "class-validator";

export class UpdateTelesalesTaskDto {
  @IsOptional()
  @IsString()
  @Length(1, 20)
  phone?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  phones?: string[];

  @IsOptional()
  @IsString()
  customerName?: string;

  @IsOptional()
  @IsUUID()
  customerId?: string;

  @IsOptional()
  @IsUUID()
  assignedUserId?: string; // User được assign task

  @IsOptional()
  @IsUUID()
  assignedByUserId?: string; // User assign task

  @IsOptional()
  @IsUUID()
  groupUserId?: string;

  @IsOptional()
  @IsUUID()
  adsUserId?: string;

  @IsOptional()
  @IsUUID()
  statusId?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;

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
