import { Controller, Get, Param, Patch, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import {
  ConversationService,
  ConversationWithAdClicks,
} from "./conversation.service";
import { MarkConversationAsUnreadUseCase } from "./application/use-cases/mark-conversation-as-unread.usecase";
import { ConversationEntity } from "./entities/conversation.entity";

/**
 * Controller quản lý conversations
 */
@UseGuards(JwtAuthGuard)
@Controller("conversations")
export class ConversationController {
  constructor(
    private readonly conversationService: ConversationService,
    private readonly markConversationAsUnreadUseCase: MarkConversationAsUnreadUseCase,
  ) {}

  /**
   * Lấy conversation theo ID với các thông tin liên quan (ví dụ: conversation_ad_click)
   */
  @Get(":id")
  async getById(@Param("id") id: string): Promise<ConversationWithAdClicks> {
    return this.conversationService.getById(id);
  }

  /**
   * Đánh dấu conversation chưa đọc (set isRead = false)
   */
  @Patch(":id/mark-as-unread")
  async markAsUnread(@Param("id") id: string): Promise<ConversationEntity> {
    return this.markConversationAsUnreadUseCase.execute(id);
  }
}
