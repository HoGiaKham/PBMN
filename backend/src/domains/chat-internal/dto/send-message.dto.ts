import {
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from "class-validator";

export class SendMessageDto {
  @IsString()
  @MaxLength(5000)
  content: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  messageType?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  overrideSenderId?: string;
}
