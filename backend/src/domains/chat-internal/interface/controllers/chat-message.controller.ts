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
import { QueryRoomMessagesDto } from "../../application/dto/query-room-messages.dto";
import { MarkMessagesReadDto } from "../../application/dto/mark-messages-read.dto";
import { GetMessagesWithReadStateUseCase } from "../../application/use-cases/get-messages-with-read-state.usecase";
import { MarkMessagesAsReadUseCase } from "../../application/use-cases/mark-messages-as-read.usecase";

@Controller("chat-internal/conversations/:roomId/messages")
@UseGuards(JwtAuthGuard)
export class ChatMessageController {
  constructor(
    private readonly getMessagesWithReadStateUseCase: GetMessagesWithReadStateUseCase,
    private readonly markMessagesAsReadUseCase: MarkMessagesAsReadUseCase,
  ) {}

  @Get()
  async getMessages(
    @Param("roomId") roomId: string,
    @CurrentUserId() currentUserId: string,
    @Query() query: QueryRoomMessagesDto,
  ) {
    return this.getMessagesWithReadStateUseCase.execute(roomId, query);
  }

  @Patch("read")
  async markAsRead(
    @Param("roomId") roomId: string,
    @CurrentUserId() currentUserId: string,
    @Body() dto: MarkMessagesReadDto,
  ) {
    const updated = await this.markMessagesAsReadUseCase.execute(
      roomId,
      currentUserId,
      dto,
    );
    return { updated };
  }
}
