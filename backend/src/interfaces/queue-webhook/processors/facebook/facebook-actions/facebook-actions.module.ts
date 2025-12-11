import { HttpModule } from "@nestjs/axios";
import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { ConversationAdClicksModule } from "src/domains/conversation-ad-clicks/conversation-ad-clicks.module";
import { ConversationModule } from "src/domains/conversation/conversation.module";
import { FacebookCommentsModule } from "src/domains/facebook-domain/facebook-comments/facebook-comments.module";
import { FacebookConversationModule } from "src/domains/facebook-domain/facebook-conversations/facebook-conversation.module";
import { FacebookMessageModule } from "src/domains/facebook-domain/facebook-messages/facebook-message.module";
import { MessageModule } from "src/domains/message/message.module";
import { NotificationsModule } from "src/domains/notifications/notifications.module";
import { TelesalesModule } from "src/domains/telesales/telesales.module";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import {
  QUEUES,
  WEBHOOK_QUEUE_CONNECTION,
} from "src/shared/value-objects/queue.constants";
import { FacebookWebhookProducer } from "../../../producers/facebook-webhook.producer";
import { FacebookActionExecutorRegistry } from "./facebook-action-executor.registry";
import { FacebookCommentExecutor } from "./facebook-comment.executor";
import { FacebookDeliveryExecutor } from "./facebook-delivery.executor";
import { FacebookMessageExecutor } from "./facebook-message.executor";
import { FacebookReferralExecutor } from "./facebook-referral.executor";

@Module({
  imports: [
    HttpModule,
    BullModule.registerQueue({
      name: QUEUES.FACEBOOK_WEBHOOK,
      configKey: WEBHOOK_QUEUE_CONNECTION,
      defaultJobOptions: {
        removeOnComplete: true,
        removeOnFail: true,
      },
    }),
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
    FacebookWebhookProducer,
  ],
  exports: [FacebookActionExecutorRegistry],
})
export class FacebookActionsModule {}
