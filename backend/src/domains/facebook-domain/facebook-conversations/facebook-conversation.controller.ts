import { Body, Controller, Param, Post, UseGuards } from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { GetConversationsByChannelDto, GetConversationsByIdsDto } from "./dto/get-conversation.dto";
import { FacebookConversationEntity } from "./entities/facebook-conversation.entity";
import { FacebookConversationService } from "./facebook-conversation.service";

@UseGuards(JwtAuthGuard)
@Controller("facebook/conversations")
export class FacebookConversationController {
  constructor(
    private readonly facebookConversationService: FacebookConversationService,
  ) { }

  @Post("groups/search")
  async getConversationsByIds(
    @CurrentUserId() userId: number,
    @Body() body: GetConversationsByIdsDto,
  ): Promise<PaginatedResult<FacebookConversationEntity>> {
    return this.facebookConversationService.getByGroupIds(
      userId,
      body.groupIds,
      body,
    );
  }

  @Post(":channelId/search")
  async getConversationsByChannel(
    @CurrentUserId() userId: number,
    @Param("channelId") channelId: number,
    @Body() body: GetConversationsByChannelDto,
  ): Promise<PaginatedResult<FacebookConversationEntity>> {
    return this.facebookConversationService.getByChannelId(userId, channelId, body);
  }

  /**
   * Đánh dấu conversation đã đọc - reset unreadCount về 0
   * POST /facebook/conversations/:conversationId/mark-as-read
   */
  @Post(":conversationId/mark-as-read")
  async markAsRead(
    @CurrentUserId() userId: number,
    @Param("conversationId") conversationId: number,
  ): Promise<FacebookConversationEntity> {
    return this.facebookConversationService.markAsRead(userId, conversationId);
  }
}
