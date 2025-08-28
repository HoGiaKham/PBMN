import { IsBoolean, IsNotEmpty, IsOptional, IsString } from "class-validator";

export class AdDto {
  @IsNotEmpty()
  @IsString()
  name!: string;

  // Nếu đã có postId thì dùng luôn
  @IsOptional()
  @IsString()
  postId?: string;

  // Nếu chưa có postId → cần Page + message/link
  @IsOptional()
  @IsString()
  pageId?: string;

  @IsOptional()
  @IsString()
  pageAccessToken?: string;

  @IsOptional()
  @IsString()
  message?: string;

  @IsOptional()
  @IsString()
  link?: string;

  @IsOptional()
  @IsBoolean()
  publishPost?: boolean; // default false (unpublished)
}
