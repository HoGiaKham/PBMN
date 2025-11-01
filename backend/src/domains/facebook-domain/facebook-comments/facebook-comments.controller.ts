import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookCommentsService } from "./facebook-comments.service";

@UseGuards(JwtAuthGuard)
@Controller("facebook/comments")
export class FacebookCommentsController {
  constructor(
    private readonly facebookCommentsService: FacebookCommentsService,
  ) {}

  /**
   * GET /facebook/comments/:id
   * Lấy chi tiết 1 comment
   */
  @Get(":id")
  async getComment(@Param("id") id: number) {
    return this.facebookCommentsService.getById(id);
  }

  /**
   * GET /facebook/comments/post/:postId
   * Lấy danh sách comments theo postId
   */
  @Get("post/:postId")
  async getCommentsByPostId(
    @Param("postId") postId: string,
    @Query("channelId") channelId?: number,
  ) {
    return this.facebookCommentsService.getByPostId(postId, channelId);
  }

  /**
   * GET /facebook/comments/channel/:channelId
   * Lấy danh sách comments theo channelId
   */
  @Get("channel/:channelId")
  async getCommentsByChannelId(
    @Param("channelId") channelId: number,
    @Query("limit") limit: number = 50,
    @Query("offset") offset: number = 0,
  ) {
    return this.facebookCommentsService.getByChannelId(
      channelId,
      limit,
      offset,
    );
  }
}
