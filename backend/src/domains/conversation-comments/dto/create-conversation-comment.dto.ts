import { IsNotEmpty, IsNumber, IsString, MaxLength } from "class-validator";

/**
 * DTO tạo comment mới cho conversation
 */
export class CreateConversationCommentDto {
  @IsNumber()
  @IsNotEmpty()
  conversationId: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  content: string; // Nội dung comment
}

