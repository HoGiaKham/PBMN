import { IsString, IsNotEmpty } from "class-validator";

export class DeleteCommentFromFacebookDto {
  @IsString()
  @IsNotEmpty()
  commentId: string; // Facebook comment ID

  @IsString()
  @IsNotEmpty()
  accessToken: string; // Facebook page access token
}

