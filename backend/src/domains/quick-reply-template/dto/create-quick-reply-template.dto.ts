import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";

/**
 * DTO cho message trong template
 */
export class CreateTemplateMessageDto {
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

