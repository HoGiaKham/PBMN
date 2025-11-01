import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Matches,
} from "class-validator";

/**
 * DTO tạo tag mới cho conversation
 */
export class CreateConversationTagDto {
  @IsNumber()
  @IsNotEmpty()
  conversationId: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  tagName: string;

  @IsOptional()
  @IsString()
  @Matches(/^#[0-9A-Fa-f]{6}$/, {
    message: "Color must be valid hex color (e.g. #3B82F6)",
  })
  color?: string; // Hex color
}
