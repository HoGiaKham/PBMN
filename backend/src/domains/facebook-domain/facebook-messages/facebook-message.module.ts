import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { UploadFile } from "src/domains/upload/domain/entities/upload-file.entity";
import { StorageModule } from "src/infrastructure/minio/minio.module";
import { ConversationModule } from "src/domains/conversation/conversation.module";
import { FacebookMessageService } from "./facebook-message.service";
import { GetMessageFromFacebookUseCase } from "./application/use-cases/get-message-from-facebook.usecase";
import { GetFileBufferFromMinIOUseCase } from "./application/use-cases/get-file-buffer-from-minio.usecase";
import { UploadAttachmentToFacebookUseCase } from "./application/use-cases/upload-attachment-to-facebook.usecase";
import { GetOrUploadAttachmentUseCase } from "./application/use-cases/get-or-upload-attachment.usecase";
import { FormatMessageForDatabaseUseCase } from "./application/use-cases/format-message-for-database.usecase";
import { SendReceiptTemplateToFacebookUseCase } from "./application/use-cases/send-receipt-template-to-facebook.usecase";
import { SendMessageToFacebookUseCase } from "./application/use-cases/send-message-to-facebook.usecase";
import { SyncConversationMessagesUseCase } from "./application/use-cases/sync-conversation-messages.usecase";
import { SyncMessagesFromFacebookUseCase } from "./application/use-cases/sync-messages-from-facebook.usecase";
import { MessageEntity } from "src/domains/message/domain/entities/message.entity";
import { MessageRepository } from "src/domains/message/domain/repositories/message.repository";
import { MessageRepositoryToken } from "src/shared/tokens/di.tokens";

@Module({
  imports: [
    TypeOrmModule.forFeature([UploadFile, MessageEntity]),
    HttpModule,
    ChannelsModule,
    StorageModule, // Import để inject MinIO client
    ConversationModule, // Import để dùng ConversationRepository
  ],
  controllers: [],
  providers: [
    FacebookMessageService,
    {
      provide: MessageRepositoryToken,
      useClass: MessageRepository,
    },
    GetMessageFromFacebookUseCase,
    GetFileBufferFromMinIOUseCase,
    UploadAttachmentToFacebookUseCase,
    GetOrUploadAttachmentUseCase,
    FormatMessageForDatabaseUseCase,
    SendReceiptTemplateToFacebookUseCase,
    SendMessageToFacebookUseCase,
    SyncConversationMessagesUseCase,
    SyncMessagesFromFacebookUseCase,
  ],
  exports: [
    FacebookMessageService,
    GetMessageFromFacebookUseCase,
    FormatMessageForDatabaseUseCase,
    SendReceiptTemplateToFacebookUseCase,
    SendMessageToFacebookUseCase,
    SyncConversationMessagesUseCase,
    SyncMessagesFromFacebookUseCase,
  ],
})
export class FacebookMessageModule {}
