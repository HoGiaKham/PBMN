import { IsArray, IsNotEmpty, IsString } from "class-validator";

/**
 * DTO xóa channels khỏi group
 */
export class RemoveChannelsDto {
  @IsArray()
  @IsNotEmpty()
  @IsString({ each: true })
  channelIds: string[];
}
