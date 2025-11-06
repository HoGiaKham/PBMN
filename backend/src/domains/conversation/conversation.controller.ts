import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import {
  ConversationService,
  ConversationWithAdClicks,
} from "./conversation.service";

/**
 * Controller quản lý conversations
 */
@UseGuards(JwtAuthGuard)
@Controller("conversations")
export class ConversationController {
  constructor(private readonly conversationService: ConversationService) {}

  /**
   * Lấy conversation theo ID với các thông tin liên quan (ví dụ: conversation_ad_click)
   */
  @Get(":id")
  async getById(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<ConversationWithAdClicks> {
    return this.conversationService.getById(id);
  }
}
