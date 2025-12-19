import { IsOptional, IsObject, IsString } from "class-validator";

/**
 * DTO cập nhật webhook log
 */
export class UpdateWebhookLogDto {
  @IsOptional()
  @IsString()
  event?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}


