import { IsNotEmpty, IsString, IsNumber, IsOptional, IsArray } from "class-validator";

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
  @IsString({ each: true })
  attachmentIds?: string[]; // Facebook attachment IDs đã upload trước
}
