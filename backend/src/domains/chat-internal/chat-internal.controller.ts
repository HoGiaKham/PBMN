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
import { ChatMembersService } from "./services/chat-members.service";
import { ChatRoomManagementService } from "./services/chat-room-management.service";
import { ChatConversationService } from "./services/chat-conversation.service";
import { ChatMessageService } from "./services/chat-message.service";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { SearchMembersDto } from "./dto/search-members.dto";
import { CreateDirectConversationDto } from "./dto/create-direct-conversation.dto";
import { CreateGroupConversationDto } from "./dto/create-group-conversation.dto";
import { UpdateGroupConversationDto } from "./dto/update-group-conversation.dto";
import {
  AddParticipantsDto,
  RemoveParticipantsDto,
} from "./dto/modify-participants.dto";
import { ListConversationsQueryDto } from "./dto/list-conversations-query.dto";
import { SendMessageDto } from "./dto/send-message.dto";
import { ConversationListResponse } from "./types/conversation.types";

@Controller("chat-internal")
@UseGuards(JwtAuthGuard)
export class ChatInternalController {
  constructor(
    private readonly chatMembersService: ChatMembersService,
    private readonly chatRoomManagementService: ChatRoomManagementService,
    private readonly chatConversationService: ChatConversationService,
    private readonly chatMessageService: ChatMessageService,
  ) {}

  @Get("members")
  async searchMembers(
    @CurrentUserId() currentUserId: string,
    @Query() dto: SearchMembersDto,
  ) {
    return this.chatMembersService.searchMembers(currentUserId, dto);
  }

  @Post("conversations/direct")
  async createDirectConversation(
    @CurrentUserId() currentUserId: string,
    @Body() dto: CreateDirectConversationDto,
  ) {
    return this.chatRoomManagementService.createDirectConversation(
      currentUserId,
      dto,
    );
  }

  @Post("conversations/group")
  async createGroupConversation(
    @CurrentUserId() currentUserId: string,
    @Body() dto: CreateGroupConversationDto,
  ) {
    return this.chatRoomManagementService.createGroupConversation(
      currentUserId,
      dto,
    );
  }

  @Patch("conversations/group/:roomId")
  async updateGroupConversation(
    @Param("roomId") roomId: string,
    @CurrentUserId() currentUserId: string,
    @Body() dto: UpdateGroupConversationDto,
  ) {
    return this.chatRoomManagementService.updateGroupConversation(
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
    await this.chatRoomManagementService.deleteGroupConversation(
      roomId,
      currentUserId,
    );
  }

  @Post("conversations/:roomId/participants")
  @HttpCode(HttpStatus.NO_CONTENT)
  async addParticipants(
    @Param("roomId") roomId: string,
    @CurrentUserId() currentUserId: string,
    @Body() dto: AddParticipantsDto,
  ) {
    await this.chatRoomManagementService.addParticipants(
      roomId,
      currentUserId,
      dto,
    );
  }

  @Delete("conversations/:roomId/participants")
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeParticipants(
    @Param("roomId") roomId: string,
    @CurrentUserId() currentUserId: string,
    @Body() dto: RemoveParticipantsDto,
  ) {
    await this.chatRoomManagementService.removeParticipants(
      roomId,
      currentUserId,
      dto,
    );
  }

  @Get("conversations")
  async listConversations(
    @CurrentUserId() currentUserId: string,
    @Query() dto: ListConversationsQueryDto,
  ): Promise<ConversationListResponse> {
    return this.chatConversationService.listConversations(currentUserId, dto);
  }

  @Post("conversations/:roomId/messages")
  async sendMessage(
    @Param("roomId") roomId: string,
    @CurrentUserId() currentUserId: string,
    @Body() dto: SendMessageDto,
  ) {
    return this.chatMessageService.sendMessage(roomId, currentUserId, dto);
  }
}
