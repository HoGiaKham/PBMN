import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { GetConversationsByIdsDto } from "./dto/get-conversation.dto";
import { FacebookConversationService } from "./facebook-conversation.service";

@UseGuards(JwtAuthGuard)
@Controller("facebook/conversations")
export class FacebookConversationController {
  constructor(
    private readonly facebookConversationService: FacebookConversationService,
  ) { }

  @Get("group-ids")
  async getConversationsByIds(
    @Query()
    query: GetConversationsByIdsDto,
  ) {
    return this.facebookConversationService.getByGroupIds(query.groupIds);
  }

  @Get(":channelId")
  async getConversationsByChannel(@Param("channelId") channelId: number) {
    return this.facebookConversationService.getByChannelId(channelId);
  }
}
