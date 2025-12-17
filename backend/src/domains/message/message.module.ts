import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { MessageEntity } from "./domain/entities/message.entity";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";
import { MessageController } from "./interface/controllers/message.controller";
import { MessageRepository } from "./domain/repositories/message.repository";
import { MessageRepositoryToken } from "src/shared/tokens/di.tokens";
import { FacebookMessageModule } from "src/domains/facebook-domain/facebook-messages/facebook-message.module";
import { FacebookConversationModule } from "src/domains/facebook-domain/facebook-conversations/facebook-conversation.module";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { SendMessageUseCase } from "./application/use-cases/send-message.usecase";
import { SendReceiptTemplateUseCase } from "./application/use-cases/send-receipt-template.usecase";
import { UpdateMessageByMessageIdUseCase } from "./application/use-cases/update-message-by-message-id.usecase";
import { GetMessageByIdUseCase } from "./application/use-cases/get-message-by-id.usecase";
import { CreateMessageUseCase } from "./application/use-cases/create-message.usecase";
import { GetMessagesByConversationPaginatedUseCase } from "./application/use-cases/get-messages-by-conversation-paginated.usecase";

@Module({
  imports: [
    TypeOrmModule.forFeature([MessageEntity, ConversationEntity]),
    FacebookMessageModule,
    FacebookConversationModule,
    ChannelsModule,
    WebsocketModule,
  ],
  controllers: [MessageController],
  providers: [
    {
      provide: MessageRepositoryToken,
      useClass: MessageRepository,
    },
    SendMessageUseCase,
    SendReceiptTemplateUseCase,
    UpdateMessageByMessageIdUseCase,
    GetMessageByIdUseCase,
    CreateMessageUseCase,
    GetMessagesByConversationPaginatedUseCase,
  ],
  exports: [
    MessageRepositoryToken,
    UpdateMessageByMessageIdUseCase,
    GetMessageByIdUseCase,
    CreateMessageUseCase,
    GetMessagesByConversationPaginatedUseCase,
  ],
})
export class MessageModule { }
