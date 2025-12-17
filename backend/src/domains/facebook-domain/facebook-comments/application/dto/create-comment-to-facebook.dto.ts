import { IsString, IsNotEmpty, IsOptional } from "class-validator";

export class CreateCommentToFacebookDto {
  @IsString()
  @IsNotEmpty()
  postId: string; // Facebook post ID

  @IsString()
  @IsNotEmpty()
  message: string; // Nội dung comment

  @IsString()
  @IsOptional()
  parentId?: string; // Parent comment ID (nếu là reply)

  @IsString()
  @IsNotEmpty()
  accessToken: string; // Facebook page access token
}

