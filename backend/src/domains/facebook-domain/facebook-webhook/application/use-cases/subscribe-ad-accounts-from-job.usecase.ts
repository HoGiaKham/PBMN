import { Injectable } from "@nestjs/common";
import {
  FACEBOOK_AD_ACCOUNT_WEBHOOK_DEFAULT_FIELDS,
} from "src/shared/value-objects/facebook.constants";
import {
  AdAccountWebhookBatchResponse,
} from "../dto/webhook-subscription.dto";
import { SubscribeAdAccountsWebhookUseCase } from "./subscribe-ad-accounts-webhook.usecase";

@Injectable()
export class SubscribeAdAccountsFromJobUseCase {
  constructor(
    private readonly subscribeAdAccountsWebhookUseCase: SubscribeAdAccountsWebhookUseCase,
  ) {}

  /**
   * Subscribe to webhooks for Ad Accounts from job data
   *
   * @param accountId - Account ID (used as userId for the use case)
   * @param accessToken - Facebook access token
   * @param adChannels - Array of ad channel objects with id property
   * @returns AdAccountWebhookBatchResponse
   */
  async execute(
    accountId: string,
    accessToken: string,
    adChannels: Array<{ id: string }>,
  ): Promise<AdAccountWebhookBatchResponse> {
    const adAccountIds = adChannels.map((a) => a.id);

    return this.subscribeAdAccountsWebhookUseCase.execute(accountId, {
      adAccountIds,
      accessToken,
      subscribedFields: FACEBOOK_AD_ACCOUNT_WEBHOOK_DEFAULT_FIELDS,
    });
  }
}

