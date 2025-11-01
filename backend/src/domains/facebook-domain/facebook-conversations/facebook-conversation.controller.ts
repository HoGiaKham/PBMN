import { Body, Controller, Param, Post, UseGuards } from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import {
  GetConversationsByChannelDto,
  GetConversationsByIdsDto,
} from "./dto/get-conversation.dto";
import { AssignConversationDto } from "./dto/assign-conversation.dto";
import { FacebookConversationEntity } from "./entities/facebook-conversation.entity";
import { FacebookConversationService } from "./facebook-conversation.service";
import { HttpResult } from "src/shared/dtos/http-result.dto";

@UseGuards(JwtAuthGuard)
@Controller("facebook/conversations")
export class FacebookConversationController {
  constructor(
    private readonly facebookConversationService: FacebookConversationService,
  ) {}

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
    return this.facebookConversationService.getByChannelId(
      userId,
      channelId,
      body,
    );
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

  /**
   * Gán conversation cho user
   * POST /facebook/conversations/:conversationId/assign
   */
  @Post(":conversationId/assign")
  async assignConversation(
    @CurrentUserId() currentUserId: number,
    @Param("conversationId") conversationId: number,
    @Body() body: AssignConversationDto,
  ): Promise<HttpResult> {
    await this.facebookConversationService.assignConversation(
      conversationId,
      body.userId,
      currentUserId,
    );
    return {
      success: true,
      message: "Conversation assigned successfully",
    };
  }

  /**
   * Bỏ gán conversation (unassign)
   * POST /facebook/conversations/:conversationId/unassign
   */
  @Post(":conversationId/unassign")
  async unassignConversation(
    @Param("conversationId") conversationId: number,
  ): Promise<HttpResult> {
    await this.facebookConversationService.unassignConversation(conversationId);
    return {
      success: true,
      message: "Conversation unassigned successfully",
    };
  }
}
