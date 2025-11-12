import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { ChatMessageQueryService } from "../services/chat-message-query.service";
import { ChatMessageReadService } from "../services/chat-message-read.service";
import { QueryRoomMessagesDto } from "../dto/query-room-messages.dto";
import { MarkMessagesReadDto } from "../dto/mark-messages-read.dto";

@Controller("chat-internal/conversations/:roomId/messages")
@UseGuards(JwtAuthGuard)
export class ChatMessageController {
  constructor(
    private readonly chatMessageQueryService: ChatMessageQueryService,
    private readonly chatMessageReadService: ChatMessageReadService,
  ) {}

  @Get()
  async getMessages(
    @Param("roomId") roomId: string,
    @CurrentUserId() currentUserId: number,
    @Query() query: QueryRoomMessagesDto,
  ) {
    return this.chatMessageQueryService.getMessagesWithReadState(roomId, {
      limit: query.limit,
      beforeId: query.beforeId,
    });
  }

  @Patch("read")
  async markAsRead(
    @Param("roomId") roomId: string,
    @CurrentUserId() currentUserId: number,
    @Body() dto: MarkMessagesReadDto,
  ) {
    const updated = await this.chatMessageReadService.markMessagesAsRead(
      roomId,
      currentUserId,
      dto,
    );
    return { updated };
  }
}
