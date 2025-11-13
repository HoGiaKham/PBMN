import { IsNotEmpty, IsString, MaxLength } from "class-validator";

/**
 * DTO tạo comment mới cho conversation
 */
export class CreateConversationCommentDto {
  @IsString()
  @IsNotEmpty()
  conversationId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  content: string; // Nội dung comment
}
