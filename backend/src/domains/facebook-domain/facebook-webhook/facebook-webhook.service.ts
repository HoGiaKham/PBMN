import { Injectable } from "@nestjs/common";
import {
  AdAccountWebhookBatchResponse,
} from "./application/dto/webhook-subscription.dto";
import { BatchSubscribePagesWebhookUseCase } from "./application/use-cases/batch-subscribe-pages-webhook.usecase";
import { BatchUnsubscribePagesWebhookUseCase } from "./application/use-cases/batch-unsubscribe-pages-webhook.usecase";
import { SubscribeAdAccountsFromJobUseCase } from "./application/use-cases/subscribe-ad-accounts-from-job.usecase";

@Injectable()
export class FacebookWebhookService {
  constructor(
    private readonly batchSubscribePagesWebhookUseCase: BatchSubscribePagesWebhookUseCase,
    private readonly batchUnsubscribePagesWebhookUseCase: BatchUnsubscribePagesWebhookUseCase,
    private readonly subscribeAdAccountsFromJobUseCase: SubscribeAdAccountsFromJobUseCase,
  ) {}

  /**
   * Subscribe to webhooks for multiple Facebook Pages using batch API
   * Giữ lại method này để tránh phải sửa đổi các reference đang sử dụng.
   *
   * @param userId - User ID
   * @param pages - Array of page objects with id and access_token
   * @param subscribedFields - Optional array of fields to subscribe to
   * @returns Batch response with success/error details for each page
   */
  async batchSubscribePagesWebhook(
    userId: string,
    pages: Array<{ id: string; access_token: string; channelId?: string }>,
    subscribedFields?: string[],
  ): Promise<{
    success: boolean;
    message: string;
    results: Array<{
      pageId: string;
      channelId?: string;
      success: boolean;
      webhookStatus: any;
      error?: string;
    }>;
  }> {
    return this.batchSubscribePagesWebhookUseCase.execute(
      userId,
      pages,
      subscribedFields,
    );
  }

  /**
   * Unsubscribe from webhooks for multiple Facebook Pages using batch API
   * Giữ lại method này để tránh phải sửa đổi các reference đang sử dụng.
   *
   * @param userId - User ID
   * @param pages - Array of page objects with id and access_token
   * @returns Batch response with success/error details for each page
   */
  async batchUnsubscribePagesWebhook(
    userId: string,
    pages: Array<{ id: string; access_token: string; channelId?: string }>,
  ): Promise<{
    success: boolean;
    message: string;
    results: Array<{
      pageId: string;
      channelId?: string;
      success: boolean;
      webhookStatus: any;
      error?: string;
    }>;
  }> {
    return this.batchUnsubscribePagesWebhookUseCase.execute(userId, pages);
  }

  /**
   * Subscribe to webhooks for Ad Accounts from job data
   * Giữ lại method này để tránh phải sửa đổi các reference đang sử dụng.
   *
   * @param accountId - Account ID
   * @param accessToken - Facebook access token
   * @param adChannels - Array of ad channel objects with id property
   * @returns AdAccountWebhookBatchResponse
   */
  async subscribeAdAccountsFromJob(
    accountId: string,
    accessToken: string,
    adChannels: Array<{ id: string }>,
  ): Promise<AdAccountWebhookBatchResponse> {
    return this.subscribeAdAccountsFromJobUseCase.execute(
      accountId,
      accessToken,
      adChannels,
    );
  }
}
