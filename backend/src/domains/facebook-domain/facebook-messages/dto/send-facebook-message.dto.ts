import { IsNotEmpty, IsString, IsNumber, IsOptional, IsArray, ValidateNested } from "class-validator";
import { Type } from "class-transformer";

export class AttachmentInfo {
  @IsString()
  id: string;

  @IsString()
  type: "image" | "video" | "audio" | "file" | "template";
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
