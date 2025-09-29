import { IsIn, IsOptional } from "class-validator";
import { FacebookRequestDto } from "src/domains/facebook-domain/facebook/dto";

export class ListFacebookPostsDto extends FacebookRequestDto {
  @IsOptional()
  @IsIn(["posts", "published_posts", "promotable_posts", "scheduled_posts"])
  source?: "posts" | "published_posts" | "promotable_posts" | "scheduled_posts";
}
