import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookPagePost } from "src/domains/facebook-domain/facebook/types/facebook-page-post.type";
import { FacebookResponse } from "src/domains/facebook-domain/facebook/types/facebook-response.type";
import { ListFacebookPostsDto } from "src/domains/facebook-domain/facebook/types/request.types";
import { FacebookPostsService } from "./facebook-posts.service";
import { FacebookRequestDto } from "../facebook/dto";

@UseGuards(JwtAuthGuard)
@Controller("facebook/posts")
export class FacebookPostsController {
  constructor(private readonly fbPostsService: FacebookPostsService) {}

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
    return this.fbPostsService.getPagePosts(userId, q);
  }

  /**
   * GET /facebook/posts/:postId
   * 👉 Lấy chi tiết 1 bài viết trên page theo ID
   * Query:
   * - internalChannelId (number, bắt buộc)
   * - fields? (string, optional)
   */
  @Get(":postId")
  async getPostDetail(
    @CurrentUserId() userId: number,
    @Param("postId") postId: string,
    @Query() query: FacebookRequestDto,
  ): Promise<FacebookPagePost | null> {
    return this.fbPostsService.getPagePostDetail(userId, postId, query);
  }
}
