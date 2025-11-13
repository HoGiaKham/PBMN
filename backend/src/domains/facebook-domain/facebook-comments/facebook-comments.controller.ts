import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookCommentsService } from "./facebook-comments.service";
import { ChannelCommentsQueryDto } from "./dto/channel-comments-query.dto";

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
  async getComment(@Param("id") id: string) {
    return this.facebookCommentsService.getById(id);
  }

  /**
   * GET /facebook/comments/post/:postId
   * Lấy danh sách comments theo postId
   */
  @Get("post/:postId")
  async getCommentsByPostId(
    @Param("postId") postId: string,
    @Query("channelId") channelId?: string,
  ) {
    return this.facebookCommentsService.getByPostId(postId, channelId);
  }

  /**
   * GET /facebook/comments/channel/:channelId
   * Lấy danh sách comments theo channelId
   */
  @Get("channel/:channelId")
  async getCommentsByChannelId(
    @Param("channelId") channelId: string,
    @Query() query: ChannelCommentsQueryDto,
  ) {
    return this.facebookCommentsService.getByChannelId(
      channelId,
      query.limit,
      query.offset,
    );
  }
}
