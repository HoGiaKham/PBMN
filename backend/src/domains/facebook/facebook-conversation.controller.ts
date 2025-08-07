import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { FacebookConversationService } from './facebook-conversation.service';

@UseGuards(JwtAuthGuard)
@Controller('facebook/conversations')
export class FacebookConversationController {
  constructor(
    private readonly facebookConversationService: FacebookConversationService,
  ) { }

  @Get(':channelId')
  async getConversationsByChannel(@Param('channelId') channelId: number) {
    return this.facebookConversationService.getByChannelId(channelId);
  }
}
