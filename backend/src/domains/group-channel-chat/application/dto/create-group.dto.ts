import { IsNotEmpty, IsOptional, IsString, IsArray } from "class-validator";

/**
 * DTO tạo group mới
 */
export class CreateGroupDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  channelIds?: string[];
}
