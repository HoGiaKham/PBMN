import { Module } from "@nestjs/common";
import { HttpModule } from "@nestjs/axios";
import { FacebookConversationModule } from "src/domains/facebook-domain/facebook-conversations/facebook-conversation.module";
import { FacebookMessageModule } from "src/domains/facebook-domain/facebook-messages/facebook-message.module";
import { FacebookCommentsModule } from "src/domains/facebook-domain/facebook-comments/facebook-comments.module";
import { ConversationAdClicksModule } from "src/domains/conversation-ad-clicks/conversation-ad-clicks.module";
import { FacebookActionExecutorRegistry } from "./facebook-action-executor.registry";
import { FacebookMessageExecutor } from "./facebook-message.executor";
import { FacebookDeliveryExecutor } from "./facebook-delivery.executor";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { NotificationsModule } from "src/domains/notifications/notifications.module";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { FacebookCommentExecutor } from "./facebook-comment.executor";
import { FacebookReferralExecutor } from "./facebook-referral.executor";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { ConversationModule } from "src/domains/conversation/conversation.module";
import { MessageModule } from "src/domains/message/message.module";
import { TelesalesModule } from "src/domains/telesales/telesales.module";

@Module({
  imports: [
    HttpModule,
    FacebookConversationModule,
    FacebookMessageModule,
    FacebookCommentsModule,
    ConversationAdClicksModule,
    ChannelsModule,
    NotificationsModule,
    WebsocketModule,
    ProducersModule,
    ConversationModule,
    MessageModule,
    TelesalesModule,
  ],
  providers: [
    FacebookMessageExecutor,
    FacebookDeliveryExecutor,
    FacebookCommentExecutor,
    FacebookReferralExecutor,
    FacebookActionExecutorRegistry,
  ],
  exports: [FacebookActionExecutorRegistry],
})
export class FacebookActionsModule {}
