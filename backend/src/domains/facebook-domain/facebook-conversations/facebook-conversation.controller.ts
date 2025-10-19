import { Body, Controller, Param, Post, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { GetConversationsByChannelDto, GetConversationsByIdsDto } from "./dto/get-conversation.dto";
import { FacebookConversationService } from "./facebook-conversation.service";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { FacebookConversationEntity } from "./entities/facebook-conversation.entity";

@UseGuards(JwtAuthGuard)
@Controller("facebook/conversations")
export class FacebookConversationController {
  constructor(
    private readonly facebookConversationService: FacebookConversationService,
  ) {}

  @Post("groups/search")
  async getConversationsByIds(
    @Body()
    body: GetConversationsByIdsDto,
  ): Promise<PaginatedResult<FacebookConversationEntity>> {
    return this.facebookConversationService.getByGroupIds(
      body.groupIds,
      body,
    );
  }

  @Post(":channelId/search")
  async getConversationsByChannel(
    @Param("channelId") channelId: number,
    @Body() body: GetConversationsByChannelDto,
  ): Promise<PaginatedResult<FacebookConversationEntity>> {
    return this.facebookConversationService.getByChannelId(channelId, body);
  }

  /**
   * Đánh dấu conversation đã đọc - reset unreadCount về 0
   * POST /facebook/conversations/:conversationId/mark-as-read
   */
  @Post(":conversationId/mark-as-read")
  async markAsRead(
    @Param("conversationId") conversationId: number,
  ): Promise<FacebookConversationEntity> {
    return this.facebookConversationService.markAsRead(conversationId);
  }
}
