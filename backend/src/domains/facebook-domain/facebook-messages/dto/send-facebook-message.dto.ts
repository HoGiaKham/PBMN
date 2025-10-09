import { IsNotEmpty, IsString, IsNumber, IsOptional, IsArray, ValidateNested } from "class-validator";
import { Type } from "class-transformer";

export class AttachmentDto {
  @IsString()
  @IsNotEmpty()
  type: "image" | "video" | "file" | "audio";

  @IsString()
  @IsNotEmpty()
  url: string;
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
  @Type(() => AttachmentDto)
  attachments?: AttachmentDto[];
}
