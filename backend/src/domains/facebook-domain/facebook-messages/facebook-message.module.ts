import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { UploadFile } from "src/domains/upload/entities/upload-file.entity";
import { StorageModule } from "src/infrastructure/minio/minio.module";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { ConversationEntity } from "src/domains/conversation/entities/conversation.entity";
import { FacebookMessageController } from "./facebook-message.controller";
import { FacebookMessageService } from "./facebook-message.service";
import { MessageModule } from "src/domains/message/message.module";

@Module({
  imports: [
    TypeOrmModule.forFeature([ConversationEntity, UploadFile]),
    HttpModule,
    ChannelsModule,
    WebsocketModule,
    StorageModule, // Import để inject MinIO client
    MessageModule,
  ],
  controllers: [FacebookMessageController],
  providers: [FacebookMessageService],
  exports: [FacebookMessageService],
})
export class FacebookMessageModule {}
