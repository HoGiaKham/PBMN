import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookPagePost } from "src/domains/facebook-domain/facebook/types/facebook-page-post.type";
import { FacebookResponse } from "src/domains/facebook-domain/facebook/types/facebook-response.type";
import { ListFacebookPostsDto } from "src/domains/facebook-domain/facebook/types/request.types";
import { FacebookPostsService } from "./facebook-posts.service";

@UseGuards(JwtAuthGuard)
@Controller("facebook/posts")
export class FacebookPostsController {
  constructor(private readonly assetsService: FacebookPostsService) {}

  /**
   * GET /facebook/assets/posts
   * Lấy danh sách Page posts phục vụ quảng cáo (/{page_id}/promotable_posts,...)
   * Query:
   * - internalAccountId (number, bắt buộc)
   * - pageId (string, bắt buộc)
   * - source? ('posts' | 'published_posts' | 'promotable_posts' | 'scheduled_posts')
   * - fields? / limit? / after? / before?
   */
  @Get()
  getPagePosts(
    @CurrentUserId() userId: number,
    @Query() q: ListFacebookPostsDto,
  ): Promise<FacebookResponse<FacebookPagePost>> {
    return this.assetsService.getPagePosts(userId, q);
  }
}
