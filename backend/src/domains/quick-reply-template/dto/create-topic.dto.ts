import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from "class-validator";
import { Type } from "class-transformer";

/**
 * DTO tạo topic mới cho templates
 */
export class CreateTopicDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @IsOptional()
  @IsString()
  @Matches(/^#[0-9A-Fa-f]{6}$/, {
    message: "Color must be valid hex color (e.g. #3B82F6)",
  })
  color?: string; // Hex color, default: #3B82F6

  @IsString()
  @IsNotEmpty()
  @Type(() => String)
  channelId: string; // Topic thuộc channel nào
}
