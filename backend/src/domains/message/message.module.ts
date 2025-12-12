import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { MessageEntity } from "./domain/entities/message.entity";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";
import { MessageController } from "./interface/controllers/message.controller";
import { MessageService } from "./message.service";
import { MessageRepository } from "./domain/repositories/message.repository";
import { MessageRepositoryToken } from "src/shared/tokens/di.tokens";
import { FacebookMessageModule } from "src/domains/facebook-domain/facebook-messages/facebook-message.module";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { SendMessageUseCase } from "./application/use-cases/send-message.usecase";
import { SendReceiptTemplateUseCase } from "./application/use-cases/send-receipt-template.usecase";

@Module({
  imports: [
    TypeOrmModule.forFeature([MessageEntity, ConversationEntity]),
    FacebookMessageModule,
    ChannelsModule,
    WebsocketModule,
  ],
  controllers: [MessageController],
  providers: [
    MessageService,
    {
      provide: MessageRepositoryToken,
      useClass: MessageRepository,
    },
    SendMessageUseCase,
    SendReceiptTemplateUseCase,
  ],
  exports: [MessageService, MessageRepositoryToken],
})
export class MessageModule {}
