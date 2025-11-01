import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Matches,
} from "class-validator";

/**
 * DTO tạo tag mới cho một channel cụ thể
 */
export class CreateTagDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  name: string;

  @IsOptional()
  @IsString()
  @Matches(/^#[0-9A-Fa-f]{6}$/, {
    message: "Color must be valid hex color (e.g. #3B82F6)",
  })
  color?: string; // Hex color, default: #3B82F6

  @IsNumber()
  @IsNotEmpty()
  channelId: number; // Tag thuộc channel nào
}
