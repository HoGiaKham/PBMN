import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";
import { AttachmentType } from "src/shared/enums/attachment.enums";

/**
 * DTO cho attachment trong message
 * Phù hợp với Facebook Send API
 */
export class MessageAttachmentDto {
  @IsString()
  @IsNotEmpty()
  @Type(() => String)
  id: string; // ID Upload file

  @IsOptional()
  @IsString()
  attachmentId?: string; // Facebook attachment ID

  @IsEnum(AttachmentType)
  type: AttachmentType;

  @IsOptional()
  @IsString()
  url?: string; // URL để preview (optional)

  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string; // Tên file (optional)

  @IsOptional()
  @IsString()
  mimeType?: string; // MIME type (optional)

  @IsOptional()
  @IsNumber()
  size?: number; // Kích thước bytes (optional)
}

/**
 * DTO cho message trong template (update)
 */
export class UpdateTemplateMessageDto {
  @IsOptional()
  @IsString()
  text?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MessageAttachmentDto)
  attachments?: MessageAttachmentDto[];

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
