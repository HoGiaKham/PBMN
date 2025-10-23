import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { FacebookConversationEntity } from "./entities/facebook-conversation.entity";
import { FacebookConversationController } from "./facebook-conversation.controller";
import { FacebookConversationService } from "./facebook-conversation.service";
import { AccountsModule } from "src/domains/accounts/accounts.module";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { ConversationTagsModule } from "src/domains/conversation-tags/conversation-tags.module";
import { UsersModule } from "src/domains/users/users.module";

@Module({
  imports: [
    TypeOrmModule.forFeature([FacebookConversationEntity]),
    HttpModule,
    WebsocketModule,
    AccountsModule,
    ChannelsModule,
    ConversationTagsModule,
    UsersModule,
  ],
  controllers: [FacebookConversationController],
  providers: [FacebookConversationService],
  exports: [FacebookConversationService],
})
export class FacebookConversationModule {}
