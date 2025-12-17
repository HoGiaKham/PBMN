import { IsString, IsNotEmpty, IsBoolean } from "class-validator";

export class HideCommentDto {
  @IsString()
  @IsNotEmpty()
  commentId: string; // Facebook comment ID

  @IsString()
  @IsNotEmpty()
  channelId: string;

  @IsBoolean()
  @IsNotEmpty()
  isHidden: boolean; // true = hide, false = unhide
}


