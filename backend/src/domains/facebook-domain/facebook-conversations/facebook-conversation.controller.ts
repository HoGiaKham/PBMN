import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { GetConversationsByIdsDto } from "./dto/get-conversation.dto";
import { FacebookConversationService } from "./facebook-conversation.service";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { FacebookConversationEntity } from "./entities/facebook-conversation.entity";

@UseGuards(JwtAuthGuard)
@Controller("facebook/conversations")
export class FacebookConversationController {
  constructor(
    private readonly facebookConversationService: FacebookConversationService,
  ) {}

  @Get("groups")
  async getConversationsByIds(
    @Query()
    query: GetConversationsByIdsDto,
  ): Promise<PaginatedResult<FacebookConversationEntity>> {
    return this.facebookConversationService.getByGroupIds(
      query.groupIds,
      query,
    );
  }

  @Get(":channelId")
  async getConversationsByChannel(
    @Param("channelId") channelId: number,
    @Query() query: PaginatedQuery,
  ): Promise<PaginatedResult<FacebookConversationEntity>> {
    return this.facebookConversationService.getByChannelId(channelId, query);
  }
}
