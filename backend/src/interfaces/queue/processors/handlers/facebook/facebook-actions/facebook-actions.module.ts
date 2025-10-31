import { Module } from "@nestjs/common";
import { HttpModule } from "@nestjs/axios";
import { FacebookConversationModule } from "src/domains/facebook-domain/facebook-conversations/facebook-conversation.module";
import { FacebookMessageModule } from "src/domains/facebook-domain/facebook-messages/facebook-message.module";
import { FacebookCommentsModule } from "src/domains/facebook-domain/facebook-comments/facebook-comments.module";
import { FacebookActionExecutorRegistry } from "./facebook-action-executor.registry";
import { FacebookMessageExecutor } from "./facebook-message.executor";
import { FacebookDeliveryExecutor } from "./facebook-delivery.executor";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { NotificationsModule } from "src/domains/notifications/notifications.module";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { FacebookCommentExecutor } from "./facebook-comment.executor";

@Module({
  imports: [
    HttpModule,
    FacebookConversationModule,
    FacebookMessageModule,
    FacebookCommentsModule,
    ChannelsModule,
    NotificationsModule,
    WebsocketModule,
  ],
  providers: [
    FacebookMessageExecutor,
    FacebookDeliveryExecutor,
    FacebookCommentExecutor,
    FacebookActionExecutorRegistry,
  ],
  exports: [FacebookActionExecutorRegistry],
})
export class FacebookActionsModule {}
