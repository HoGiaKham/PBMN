import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ChatInternalController } from "./chat-internal.controller";
import { ChatRoom } from "./entities/chat-room.entity";
import { ChatParticipant } from "./entities/chat-participant.entity";
import { ChatMessage } from "./entities/chat-message.entity";
import { ChatMessageReceipt } from "./entities/chat-message-receipt.entity";
import { ChatRoomRepository } from "./repositories/chat-room.repository";
import { ChatParticipantRepository } from "./repositories/chat-participant.repository";
import { ChatMessageRepository } from "./repositories/chat-message.repository";
import { ChatMessageReceiptRepository } from "./repositories/chat-message-receipt.repository";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { User } from "../users/domain/entities/user.entity";
import { ChatMembersService } from "./services/chat-members.service";
import { ChatRoomManagementService } from "./services/chat-room-management.service";
import { ChatConversationService } from "./services/chat-conversation.service";
import { ChatMessageService } from "./services/chat-message.service";
import { ChatMessageReadService } from "./services/chat-message-read.service";
import { ChatMessageQueryService } from "./services/chat-message-query.service";
import { ChatMessageController } from "./controllers/chat-message.controller";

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
  ],
  controllers: [ChatInternalController, ChatMessageController],
  providers: [
    ChatMembersService,
    ChatRoomManagementService,
    ChatConversationService,
    ChatMessageService,
    ChatMessageReadService,
    ChatMessageQueryService,
    ChatRoomRepository,
    ChatParticipantRepository,
    ChatMessageRepository,
    ChatMessageReceiptRepository,
  ],
  exports: [
    ChatMembersService,
    ChatRoomManagementService,
    ChatConversationService,
    ChatMessageService,
    ChatMessageReadService,
    ChatMessageQueryService,
  ],
})
export class ChatInternalModule {}
