import { IsString, IsNotEmpty, IsOptional } from "class-validator";

export class SendCommentDto {
  @IsString()
  @IsNotEmpty()
  provider: string; // Provider name (e.g., "facebook")

  @IsString()
  @IsNotEmpty()
  postId: string; // Facebook post ID

  @IsString()
  @IsNotEmpty()
  message: string; // Nội dung comment

  @IsString()
  @IsNotEmpty()
  channelId: string;

  @IsString()
  @IsOptional()
  parentId?: string; // Parent comment ID (nếu là reply)

  @IsString()
  @IsOptional()
  conversationId?: string; // Conversation ID (optional)
}


