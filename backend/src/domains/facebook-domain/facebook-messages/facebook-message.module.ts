import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { UploadFile } from "src/domains/upload/entities/upload-file.entity";
import { StorageModule } from "src/infrastructure/minio/minio.module";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { FacebookConversationEntity } from "../facebook-conversations/entities/facebook-conversation.entity";
import { FacebookMessageEntity } from "./entities/facebook-message.entity";
import { FacebookMessageController } from "./facebook-message.controller";
import { FacebookMessageService } from "./facebook-message.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      FacebookConversationEntity,
      FacebookMessageEntity,
      UploadFile,
    ]),
    HttpModule,
    ChannelsModule,
    WebsocketModule,
    StorageModule, // Import để inject MinIO client
  ],
  controllers: [FacebookMessageController],
  providers: [FacebookMessageService],
  exports: [FacebookMessageService],
})
export class FacebookMessageModule { }
