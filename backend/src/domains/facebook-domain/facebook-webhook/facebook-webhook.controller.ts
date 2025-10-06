import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Delete,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookWebhookService } from "./facebook-webhook.service";
import {
  AdAccountWebhookBatchResponse,
  AdAccountWebhookSubscriptionDto,
  WebhookSubscriptionDto,
  WebhookSubscriptionResponse,
  WebhookUnsubscriptionDto,
} from "./dto/webhook-subscription.dto";

@UseGuards(JwtAuthGuard)
@Controller("facebook/webhook")
export class FacebookWebhookController {
  constructor(
    private readonly facebookWebhookService: FacebookWebhookService,
  ) { }

  /**
   * [POST] /facebook/webhook/subscribe
   * Subscribe to Facebook page webhooks with custom fields
   * @param userId - Current user ID
   * @param dto - Webhook subscription data
   * @returns WebhookSubscriptionResponse
   */
  @Post("/subscribe")
  async subscribeWebhook(
    @CurrentUserId() userId: number,
    @Body() dto: WebhookSubscriptionDto,
  ): Promise<WebhookSubscriptionResponse> {
    return this.facebookWebhookService.subscribeToWebhook(userId, dto);
  }

  /**
   * [DELETE] /facebook/webhook/unsubscribe
   * Unsubscribe from Facebook page webhooks
   * @param userId - Current user ID
   * @param dto - Webhook unsubscription data
   * @returns WebhookSubscriptionResponse
   */
  @Delete("/unsubscribe")
  async unsubscribeWebhook(
    @CurrentUserId() userId: number,
    @Body() dto: WebhookUnsubscriptionDto,
  ): Promise<WebhookSubscriptionResponse> {
    return this.facebookWebhookService.unsubscribeFromWebhook(userId, dto);
  }

  /**
   * [GET] /facebook/webhook/status/:pageId
   * Check webhook subscription status for a Facebook page
   * @param userId - Current user ID
   * @param pageId - Facebook page ID
   * @param accessToken - Facebook access token
   * @returns WebhookSubscriptionResponse
   */
  @Get("/status/:pageId")
  async checkWebhookStatus(
    @CurrentUserId() userId: number,
    @Param("pageId") pageId: string,
    @Query("accessToken") accessToken: string,
  ): Promise<WebhookSubscriptionResponse> {
    if (pageId.startsWith("act_")) {
      return this.facebookWebhookService.checkAdWebhookStatus(
        userId,
        pageId,
        accessToken,
      );
    }
    return this.facebookWebhookService.checkWebhookStatus(
      userId,
      pageId,
      accessToken,
    );
  }

  /**
   * [POST] /facebook/webhook/ad-accounts/subscribe
   * Subscribe to webhooks for multiple Ad Accounts using batch API
   * @param userId - Current user ID
   * @param dto - Ad Account webhook subscription data
   * @returns AdAccountWebhookBatchResponse
   */
  @Post("/ad-accounts/subscribe")
  async subscribeAdAccountsWebhook(
    @CurrentUserId() userId: number,
    @Body() dto: AdAccountWebhookSubscriptionDto,
  ): Promise<AdAccountWebhookBatchResponse> {
    return this.facebookWebhookService.subscribeAdAccountsWebhook(userId, dto);
  }
}
