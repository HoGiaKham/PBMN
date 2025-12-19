import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ChatInternalController } from "./interface/controllers/chat-internal.controller";
import { ChatRoom } from "./domain/entities/chat-room.entity";
import { ChatParticipant } from "./domain/entities/chat-participant.entity";
import { ChatMessage } from "./domain/entities/chat-message.entity";
import { ChatMessageReceipt } from "./domain/entities/chat-message-receipt.entity";
import { ChatRoomRepository } from "./domain/repositories/chat-room.repository";
import { ChatParticipantRepository } from "./domain/repositories/chat-participant.repository";
import { ChatMessageRepository } from "./domain/repositories/chat-message.repository";
import { ChatMessageReceiptRepository } from "./domain/repositories/chat-message-receipt.repository";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { User } from "../users/domain/entities/user.entity";
import { UsersModule } from "../users/users.module";
import { ChatMessageReadService } from "./services/chat-message-read.service";
import { ChatMessageController } from "./interface/controllers/chat-message.controller";
import { SearchMembersUseCase } from "./application/use-cases/search-members.usecase";
import { CreateDirectConversationUseCase } from "./application/use-cases/create-direct-conversation.usecase";
import { CreateGroupConversationUseCase } from "./application/use-cases/create-group-conversation.usecase";
import { UpdateGroupConversationUseCase } from "./application/use-cases/update-group-conversation.usecase";
import { DeleteGroupConversationUseCase } from "./application/use-cases/delete-group-conversation.usecase";
import { AddParticipantsUseCase } from "./application/use-cases/add-participants.usecase";
import { RemoveParticipantsUseCase } from "./application/use-cases/remove-participants.usecase";
import { ListConversationsUseCase } from "./application/use-cases/list-conversations.usecase";
import { SendMessageUseCase } from "./application/use-cases/send-message.usecase";
import { GetMessagesWithReadStateUseCase } from "./application/use-cases/get-messages-with-read-state.usecase";
import { MarkMessagesAsReadUseCase } from "./application/use-cases/mark-messages-as-read.usecase";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ChatRoom,
      ChatParticipant,
      ChatMessage,
      ChatMessageReceipt,
      User,
    ]),
    WebsocketModule,
    UsersModule,
  ],
  controllers: [ChatInternalController, ChatMessageController],
  providers: [
    // Repositories
    ChatRoomRepository,
    ChatParticipantRepository,
    ChatMessageRepository,
    ChatMessageReceiptRepository,
    // Helper service (used by use cases)
    ChatMessageReadService,
    // Use cases
    SearchMembersUseCase,
    CreateDirectConversationUseCase,
    CreateGroupConversationUseCase,
    UpdateGroupConversationUseCase,
    DeleteGroupConversationUseCase,
    AddParticipantsUseCase,
    RemoveParticipantsUseCase,
    ListConversationsUseCase,
    SendMessageUseCase,
    GetMessagesWithReadStateUseCase,
    MarkMessagesAsReadUseCase,
  ],
  exports: [
    ChatMessageReadService,
    SearchMembersUseCase,
    CreateDirectConversationUseCase,
    CreateGroupConversationUseCase,
    UpdateGroupConversationUseCase,
    DeleteGroupConversationUseCase,
    AddParticipantsUseCase,
    RemoveParticipantsUseCase,
    ListConversationsUseCase,
    SendMessageUseCase,
    GetMessagesWithReadStateUseCase,
    MarkMessagesAsReadUseCase,
  ],
})
export class ChatInternalModule {}
