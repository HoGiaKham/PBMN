import { Type } from "class-transformer";
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from "class-validator";
import { AttachmentType } from "src/shared/enums/attachment.enums";

export class AttachmentInfo {
  @IsString()
  @IsNotEmpty()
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

export class SendMessageDto {
  @IsString()
  @IsNotEmpty()
  provider: string; // Provider name (e.g., "facebook")

  @IsString()
  @IsNotEmpty()
  psid: string;

  @IsString()
  @IsOptional()
  message?: string;

  // @IsString()
  // @IsNotEmpty()
  // conversationId: string;

  @IsString()
  @IsNotEmpty()
  channelId: string;

  @IsString()
  @IsOptional()
  replyId?: string; // Internal message ID

  @IsString()
  @IsOptional()
  replyMessageId?: string; // Facebook message ID (mid)

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => AttachmentInfo)
  attachments?: AttachmentInfo[];

  @IsString()
  @IsOptional()
  commentId?: string; // Facebook comment ID (for private reply to comment)

  @IsString()
  @IsOptional()
  threadId?: string; // Facebook thread ID (for subsequent messages in private reply thread)
}
