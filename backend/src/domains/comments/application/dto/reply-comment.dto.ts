import { IsString, IsNotEmpty, IsOptional } from "class-validator";

export class ReplyCommentDto {
  @IsString()
  @IsNotEmpty()
  commentId: string; // Parent comment ID

  @IsString()
  @IsNotEmpty()
  message: string; // Nội dung reply

  @IsString()
  @IsNotEmpty()
  channelId: string;

  @IsString()
  @IsOptional()
  postId?: string; // Post ID (optional, có thể lấy từ comment)
}


