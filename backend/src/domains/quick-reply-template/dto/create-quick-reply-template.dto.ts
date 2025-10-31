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
  @IsNumber()
  @IsNotEmpty()
  id: number; // ID Upload file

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
 * DTO cho message trong template
 */
export class CreateTemplateMessageDto {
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
 * DTO tạo template tin nhắn nhanh mới cho một channel cụ thể
 */
export class CreateQuickReplyTemplateDto {
  @IsNumber()
  @IsNotEmpty()
  channelId: number; // Template thuộc channel nào

  @IsOptional()
  @IsString()
  topicId?: string; // Template thuộc topic nào (UUID, có thể null)

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsNumber()
  order?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateTemplateMessageDto)
  messages: CreateTemplateMessageDto[];
}

