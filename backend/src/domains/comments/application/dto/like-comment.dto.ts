import { IsString, IsNotEmpty } from "class-validator";

export class LikeCommentDto {
  @IsString()
  @IsNotEmpty()
  commentId: string; // Facebook comment ID

  @IsString()
  @IsNotEmpty()
  channelId: string;
}


