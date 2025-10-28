import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FacebookConversationEntity } from "../facebook-conversations/entities/facebook-conversation.entity";
import { FacebookMessageController } from "./facebook-message.controller";
import { FacebookMessageService } from "./facebook-message.service";
import { FacebookMessageEntity } from "./entities/facebook-message.entity";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { FacebookConversationModule } from "../facebook-conversations/facebook-conversation.module";
import { FacebookAttachmentsModule } from "../facebook-attachments/facebook-attachments.module";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      FacebookConversationEntity,
      FacebookMessageEntity,
    ]),
    HttpModule,
    ChannelsModule,
    WebsocketModule,
    FacebookConversationModule,
    FacebookAttachmentsModule,
  ],
  controllers: [FacebookMessageController],
  providers: [FacebookMessageService],
  exports: [FacebookMessageService],
})
export class FacebookMessageModule {}
