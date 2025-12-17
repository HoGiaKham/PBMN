import { IsString, IsNotEmpty } from "class-validator";

export class DeleteCommentDto {
  @IsString()
  @IsNotEmpty()
  commentId: string; // Facebook comment ID

  @IsString()
  @IsNotEmpty()
  channelId: string;
}


