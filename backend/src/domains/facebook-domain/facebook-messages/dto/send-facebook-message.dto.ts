import { IsNotEmpty, IsString, IsNumber, IsOptional, IsArray, ValidateNested, IsEnum } from "class-validator";
import { Type } from "class-transformer";
import { AttachmentType } from "src/shared/enums/attachment.enums";

export class AttachmentInfo {
  @IsString()
  id: string;

  @IsEnum(AttachmentType)
  type: AttachmentType;

  @IsString()
  @IsOptional()
  name?: string; // Tên file gốc (để hiển thị cho người nhận)
}

export class SendFacebookMessageDto {
  @IsString()
  @IsNotEmpty()
  psid: string;

  @IsString()
  @IsOptional()
  message?: string;

  @IsNumber()
  conversationId: number;

  @IsNumber()
  channelId: number;

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => AttachmentInfo)
  attachments?: AttachmentInfo[]; // Facebook attachment với ID và type
}
