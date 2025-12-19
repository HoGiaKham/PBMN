import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { SearchMembersDto } from "../../application/dto/search-members.dto";
import { CreateDirectConversationDto } from "../../application/dto/create-direct-conversation.dto";
import { CreateGroupConversationDto } from "../../application/dto/create-group-conversation.dto";
import { UpdateGroupConversationDto } from "../../application/dto/update-group-conversation.dto";
import {
  AddParticipantsDto,
  RemoveParticipantsDto,
} from "../../application/dto/modify-participants.dto";
import { ListConversationsQueryDto } from "../../application/dto/list-conversations-query.dto";
import { SendMessageDto } from "../../application/dto/send-message.dto";
import { ConversationListResponse } from "../../types/conversation.types";
import { SearchMembersUseCase } from "../../application/use-cases/search-members.usecase";
import { CreateDirectConversationUseCase } from "../../application/use-cases/create-direct-conversation.usecase";
import { CreateGroupConversationUseCase } from "../../application/use-cases/create-group-conversation.usecase";
import { UpdateGroupConversationUseCase } from "../../application/use-cases/update-group-conversation.usecase";
import { DeleteGroupConversationUseCase } from "../../application/use-cases/delete-group-conversation.usecase";
import { AddParticipantsUseCase } from "../../application/use-cases/add-participants.usecase";
import { RemoveParticipantsUseCase } from "../../application/use-cases/remove-participants.usecase";
import { ListConversationsUseCase } from "../../application/use-cases/list-conversations.usecase";
import { SendMessageUseCase } from "../../application/use-cases/send-message.usecase";

@Controller("chat-internal")
@UseGuards(JwtAuthGuard)
export class ChatInternalController {
  constructor(
    private readonly searchMembersUseCase: SearchMembersUseCase,
    private readonly createDirectConversationUseCase: CreateDirectConversationUseCase,
    private readonly createGroupConversationUseCase: CreateGroupConversationUseCase,
    private readonly updateGroupConversationUseCase: UpdateGroupConversationUseCase,
    private readonly deleteGroupConversationUseCase: DeleteGroupConversationUseCase,
    private readonly addParticipantsUseCase: AddParticipantsUseCase,
    private readonly removeParticipantsUseCase: RemoveParticipantsUseCase,
    private readonly listConversationsUseCase: ListConversationsUseCase,
    private readonly sendMessageUseCase: SendMessageUseCase,
  ) {}

  @Get("members")
  async searchMembers(
    @CurrentUserId() currentUserId: string,
    @Query() dto: SearchMembersDto,
  ) {
    return this.searchMembersUseCase.execute(currentUserId, dto);
  }

  @Post("conversations/direct")
  async createDirectConversation(
    @CurrentUserId() currentUserId: string,
    @Body() dto: CreateDirectConversationDto,
  ) {
    return this.createDirectConversationUseCase.execute(currentUserId, dto);
  }

  @Post("conversations/group")
  async createGroupConversation(
    @CurrentUserId() currentUserId: string,
    @Body() dto: CreateGroupConversationDto,
  ) {
    return this.createGroupConversationUseCase.execute(currentUserId, dto);
  }

  @Patch("conversations/group/:roomId")
  async updateGroupConversation(
    @Param("roomId") roomId: string,
    @CurrentUserId() currentUserId: string,
    @Body() dto: UpdateGroupConversationDto,
  ) {
    return this.updateGroupConversationUseCase.execute(
      roomId,
      currentUserId,
      dto,
    );
  }

  @Delete("conversations/group/:roomId")
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteGroupConversation(
    @Param("roomId") roomId: string,
    @CurrentUserId() currentUserId: string,
  ) {
    await this.deleteGroupConversationUseCase.execute(roomId, currentUserId);
  }

  @Post("conversations/:roomId/participants")
  @HttpCode(HttpStatus.NO_CONTENT)
  async addParticipants(
    @Param("roomId") roomId: string,
    @CurrentUserId() currentUserId: string,
    @Body() dto: AddParticipantsDto,
  ) {
    await this.addParticipantsUseCase.execute(roomId, currentUserId, dto);
  }

  @Delete("conversations/:roomId/participants")
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeParticipants(
    @Param("roomId") roomId: string,
    @CurrentUserId() currentUserId: string,
    @Body() dto: RemoveParticipantsDto,
  ) {
    await this.removeParticipantsUseCase.execute(roomId, currentUserId, dto);
  }

  @Get("conversations")
  async listConversations(
    @CurrentUserId() currentUserId: string,
    @Query() dto: ListConversationsQueryDto,
  ): Promise<ConversationListResponse> {
    return this.listConversationsUseCase.execute(currentUserId, dto);
  }

  @Post("conversations/:roomId/messages")
  async sendMessage(
    @Param("roomId") roomId: string,
    @CurrentUserId() currentUserId: string,
    @Body() dto: SendMessageDto,
  ) {
    return this.sendMessageUseCase.execute(roomId, currentUserId, dto);
  }
}
