import { IsNotEmpty, IsString, IsNumber } from "class-validator";

export class SendFacebookMessageDto {
  @IsString()
  @IsNotEmpty()
  psid: string;

  @IsString()
  @IsNotEmpty()
  message: string;

  @IsNumber()
  conversationId: number;

  @IsNumber()
  channelId: number;
}
