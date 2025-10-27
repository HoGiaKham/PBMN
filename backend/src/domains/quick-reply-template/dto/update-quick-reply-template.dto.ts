import {
  IsArray,
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";

/**
 * DTO cho message trong template (update)
 */
export class UpdateTemplateMessageDto {
  @IsOptional()
  @IsString()
  text?: string;

  @IsOptional()
  @IsString()
  attachmentUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  attachmentType?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  attachmentName?: string;

  @IsOptional()
  @IsString()
  attachmentMimeType?: string;

  @IsOptional()
  @IsNumber()
  attachmentSize?: number;

  @IsNumber()
  order: number;
}

/**
 * DTO cập nhật template tin nhắn nhanh
 */
export class UpdateQuickReplyTemplateDto {
  @IsOptional()
  @IsString()
  topicId?: string; // Template thuộc topic nào (UUID, có thể null để unassign)

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsNumber()
  order?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateTemplateMessageDto)
  messages?: UpdateTemplateMessageDto[];
}

