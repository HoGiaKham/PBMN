import { IsNotEmpty, IsString, MaxLength } from "class-validator";

/**
 * DTO cập nhật comment
 */
export class UpdateConversationCommentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  content: string;
}

