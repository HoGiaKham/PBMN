import { IsArray, IsNotEmpty, IsString } from "class-validator";

/**
 * DTO thêm channels vào group
 */
export class AddChannelsDto {
  @IsArray()
  @IsNotEmpty()
  @IsString({ each: true })
  channelIds: string[];
}
