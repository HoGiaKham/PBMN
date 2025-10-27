import { Type } from "class-transformer";
import { IsArray, IsNotEmpty, IsNumber } from "class-validator";

/**
 * DTO để lấy settings của nhiều channels
 */
export class GetChannelSettingsDto {
  @IsArray()
  @IsNotEmpty()
  @IsNumber({}, { each: true })
  @Type(() => Number)
  channelIds: number[]; // Danh sách channel IDs cần lấy settings
}

