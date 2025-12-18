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
import {
  AdAccountWebhookBatchResponse,
  AdAccountWebhookSubscriptionDto,
  WebhookSubscriptionDto,
  WebhookSubscriptionResponse,
  WebhookUnsubscriptionDto,
} from "../../application/dto/webhook-subscription.dto";
import { SubscribeToWebhookUseCase } from "../../application/use-cases/subscribe-to-webhook.usecase";
import { UnsubscribeFromWebhookUseCase } from "../../application/use-cases/unsubscribe-from-webhook.usecase";
import { CheckWebhookStatusUseCase } from "../../application/use-cases/check-webhook-status.usecase";
import { CheckAdWebhookStatusUseCase } from "../../application/use-cases/check-ad-webhook-status.usecase";
import { SubscribeAdAccountsWebhookUseCase } from "../../application/use-cases/subscribe-ad-accounts-webhook.usecase";

@UseGuards(JwtAuthGuard)
@Controller("facebook/webhook")
export class FacebookWebhookController {
  constructor(
    private readonly subscribeToWebhookUseCase: SubscribeToWebhookUseCase,
    private readonly unsubscribeFromWebhookUseCase: UnsubscribeFromWebhookUseCase,
    private readonly checkWebhookStatusUseCase: CheckWebhookStatusUseCase,
    private readonly checkAdWebhookStatusUseCase: CheckAdWebhookStatusUseCase,
    private readonly subscribeAdAccountsWebhookUseCase: SubscribeAdAccountsWebhookUseCase,
  ) {}

  /**
   * [POST] /facebook/webhook/subscribe
   * Subscribe to Facebook page webhooks with custom fields
   * @param userId - Current user ID
   * @param dto - Webhook subscription data
   * @returns WebhookSubscriptionResponse
   */
  @Post("/subscribe")
  async subscribeWebhook(
    @CurrentUserId() userId: string,
    @Body() dto: WebhookSubscriptionDto,
  ): Promise<WebhookSubscriptionResponse> {
    return this.subscribeToWebhookUseCase.execute(userId, dto);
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
    @CurrentUserId() userId: string,
    @Body() dto: WebhookUnsubscriptionDto,
  ): Promise<WebhookSubscriptionResponse> {
    return this.unsubscribeFromWebhookUseCase.execute(userId, dto);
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
    @CurrentUserId() userId: string,
    @Param("pageId") pageId: string,
    @Query("accessToken") accessToken: string,
  ): Promise<WebhookSubscriptionResponse> {
    if (pageId.startsWith("act_")) {
      return this.checkAdWebhookStatusUseCase.execute(
        userId,
        pageId,
        accessToken,
      );
    }
    return this.checkWebhookStatusUseCase.execute(userId, pageId, accessToken);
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
    @CurrentUserId() userId: string,
    @Body() dto: AdAccountWebhookSubscriptionDto,
  ): Promise<AdAccountWebhookBatchResponse> {
    return this.subscribeAdAccountsWebhookUseCase.execute(userId, dto);
  }
}

