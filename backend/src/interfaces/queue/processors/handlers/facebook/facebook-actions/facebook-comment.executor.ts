import { Injectable, Logger } from "@nestjs/common";
import { ChannelsService } from "src/domains/channels/channels.service";
import { FacebookConversationService } from "src/domains/facebook-domain/facebook-conversations/facebook-conversation.service";
import { FacebookMessageService } from "src/domains/facebook-domain/facebook-messages/facebook-message.service";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { FACEBOOK_ACTIONS } from "src/shared/value-objects/queue.constants";
import { IFacebookActionExecutor } from "./facebook-action-executor.interface";

@Injectable()
export class FacebookCommentExecutor implements IFacebookActionExecutor {
  private readonly logger = new Logger(FacebookCommentExecutor.name);
  readonly type = FACEBOOK_ACTIONS.FACEBOOK_COMMENT;

  constructor(
    private readonly notificationGateway: NotificationGateway,
    private readonly channelsService: ChannelsService,
    private readonly facebookMessageService: FacebookMessageService,
    private readonly facebookConversationService: FacebookConversationService,
  ) { }


  async execute(payload: any): Promise<HttpResult> {

    console.log(payload);
    
    return {
      success: true,
      message: `Processed messages`,
    };
  }
}
