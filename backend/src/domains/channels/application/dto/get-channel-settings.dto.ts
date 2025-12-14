import { IsArray, IsNotEmpty, IsString } from "class-validator";

/**
 * DTO để lấy settings của nhiều channels
 */
export class GetChannelSettingsDto {
  @IsArray()
  @IsNotEmpty()
  @IsString({ each: true })
  channelIds: string[]; // Danh sách channel IDs cần lấy settings
}
