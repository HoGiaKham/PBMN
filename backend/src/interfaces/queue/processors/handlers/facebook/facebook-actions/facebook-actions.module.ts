import { Module } from "@nestjs/common";
import { FacebookConversationModule } from "src/domains/facebook-domain/facebook-conversations/facebook-conversation.module";
import { FacebookMessageModule } from "src/domains/facebook-domain/facebook-messages/facebook-message.module";
import { FacebookActionExecutorRegistry } from "./facebook-action-executor.registry";
import { FacebookMessageExecutor } from "./facebook-message.executor";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { NotificationsModule } from "src/domains/notifications/notifications.module";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";

@Module({
  imports: [FacebookConversationModule, FacebookMessageModule, ChannelsModule, NotificationsModule, WebsocketModule],
  providers: [FacebookMessageExecutor, FacebookActionExecutorRegistry],
  exports: [FacebookActionExecutorRegistry],
})
export class FacebookActionsModule { }
