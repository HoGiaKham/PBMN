import { IsIn, IsOptional } from "class-validator";
import { FacebookRequestDto } from "src/domains/facebook-domain/facebook/dto";

export type ListFacebookVideosParams = {
  accessToken?: string;
  internalAccountId: number;
  internalAdChannelId: number;
  accountId: string; // act_... hoặc ID
  fields?: string[] | string; // chấp nhận mảng hoặc chuỗi "a,b,c"
  limit?: number;
  after?: string;
  before?: string;
  search?: string; // filter client-side theo title/description
};

export type ListFacebookImagesParams = {
  accessToken?: string;
  internalAccountId: number;
  internalAdChannelId: number;
  accountId: string;
  fields?: string[] | string;
  limit?: number;
  after?: string;
  before?: string;
  search?: string;
};

export class ListFacebookPostsDto extends FacebookRequestDto {
  @IsOptional()
  @IsIn(["posts", "published_posts", "promotable_posts", "scheduled_posts"])
  source?: "posts" | "published_posts" | "promotable_posts" | "scheduled_posts";
}
