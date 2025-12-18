import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { GetAllChannelsUseCase } from "src/domains/channels/application/use-cases/get-all-channels.usecase";
import { CreateOrUpdateChannelsUseCase } from "src/domains/channels/application/use-cases/create-or-update-channels.usecase";
import { CreateOrUpdateChannelDto } from "src/domains/channels/application/dto/create-or-update-channel.dto";
import { ChannelProviderEnum } from "src/domains/channels/application/shared/types/channel-provider.type";
import { FacebookPage } from "src/domains/facebook-domain/facebook/types/facebook-page.type";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { SyncAccountJob } from "../../../interfaces/facebook-sync-jobs";
import { IJobHandler } from "../../../interfaces/job-handler.interface";
import { GetAllAdChannelsUseCase } from "src/domains/channels/application/use-cases/get-all-ad-channels.usecase";
import { CreateOrUpdateAdChannelsUseCase } from "src/domains/channels/application/use-cases/create-or-update-ad-channels.usecase";
import { CreateOrUpdateAdChannelDto } from "src/domains/channels/application/dto/create-or-update-ad-channel.dto";
import { FacebookAdAccount } from "src/domains/facebook-domain/facebook/types";
import { AdChannelProviderEnum } from "src/domains/channels/application/shared/types/ad-channel-provider.type";

@Injectable()
export class FacebookSyncAccountHandler implements IJobHandler<SyncAccountJob> {
  private readonly logger = new Logger(FacebookSyncAccountHandler.name);
  readonly key = JOBS.SYNC_ACCOUNT;

  constructor(
    private readonly http: HttpService,
    private readonly getAllChannelsUseCase: GetAllChannelsUseCase,
    private readonly createOrUpdateChannelsUseCase: CreateOrUpdateChannelsUseCase,
    private readonly getAllAdChannelsUseCase: GetAllAdChannelsUseCase,
    private readonly createOrUpdateAdChannelsUseCase: CreateOrUpdateAdChannelsUseCase,
  ) {}

  async handle(job: Job<SyncAccountJob>) {
    const { accountId, accessToken, userId, expiresAt } = job.data;

    await Promise.allSettled([
      this.syncChannels(userId, accountId, accessToken, expiresAt),
      this.syncAdChannels(userId, accountId, accessToken),
    ]);

    return { ok: true };
  }

  private async syncChannels(
    userId: string,
    accountId: string,
    accessToken: string,
    expiresAt: Date,
  ) {
    const existingChannels = await this.getAllChannelsUseCase.execute(
      userId,
      accountId,
      true,
    );
    const ids = existingChannels.map((item) => item.providerId);
    const pagesData = await this.fetchPagesByIds(ids, accessToken);

    const channels = this.mapFacebookPagesToChannels(
      userId,
      accountId,
      expiresAt,
      pagesData,
    );

    if (channels.length > 0) {
      await this.createOrUpdateChannelsUseCase.execute(channels);
    }
  }

  private async syncAdChannels(
    userId: string,
    accountId: string,
    accessToken: string,
  ) {
    const existingAdChannels = await this.getAllAdChannelsUseCase.execute(
      userId,
      accountId,
      true,
    );
    const ids = existingAdChannels.map((item) => item.adProviderId);
    const accountsData = await this.fetchAdAccountsByIds(ids, accessToken);

    const accounts = this.mapFacebookAccountsToAdChannels(
      userId,
      accountId,
      accessToken,
      accountsData,
    );

    if (accounts.length > 0) {
      await this.createOrUpdateAdChannelsUseCase.execute(accounts);
    }
  }

  private mapFacebookAccountsToAdChannels(
    userId: string,
    accountId: string,
    accessToken: string,
    accounts: FacebookAdAccount[],
  ): CreateOrUpdateAdChannelDto[] {
    return accounts.map((page) => ({
      userId,
      accountId,
      adProviderId: page.id,
      adProviderName: page.name,
      accessToken: accessToken,
      provider: AdChannelProviderEnum.FACEBOOK_AD,
    }));
  }

  private mapFacebookPagesToChannels(
    userId: string,
    accountId: string,
    expiresAt: Date,
    pages: FacebookPage[],
  ): CreateOrUpdateChannelDto[] {
    return pages.map((page) => ({
      userId,
      accountId,
      providerId: page.id,
      providerName: page.name,
      providerCategory: page.category,
      accessToken: page.access_token,
      provider: ChannelProviderEnum.FACEBOOK,
      expiresAt,
    }));
  }

  private async fetchPagesByIds(
    ids: string[],
    accessToken: string,
  ): Promise<FacebookPage[]> {
    const chunkSize = 50;
    const allPages: FacebookPage[] = [];

    for (let i = 0; i < ids.length; i += chunkSize) {
      const group = ids.slice(i, i + chunkSize);

      const batch = group.map((id) => ({
        method: "GET",
        relative_url: `${id}?fields=id,name,picture,access_token,category`,
      }));

      const { data: batchResponses } = await this.http.axiosRef.post(
        `${FACEBOOK_GRAPH_API_URL}`,
        { access_token: accessToken, batch },
      );

      const pages = batchResponses
        .map((resp: any) => (resp.code === 200 ? JSON.parse(resp.body) : null))
        .filter(Boolean);

      allPages.push(...pages);
    }

    return allPages;
  }

  private async fetchAdAccountsByIds(
    ids: string[],
    accessToken: string,
  ): Promise<FacebookAdAccount[]> {
    const chunkSize = 50;
    const allAdAccounts: any[] = [];

    for (let i = 0; i < ids.length; i += chunkSize) {
      const group = ids.slice(i, i + chunkSize);

      const batch = group.map((id) => ({
        method: "GET",
        relative_url: `${id}?fields=id,account_id,name,account_status,currency,timezone_name,amount_spent`,
      }));

      const { data: batchResponses } = await this.http.axiosRef.post(
        `${FACEBOOK_GRAPH_API_URL}`,
        {
          access_token: accessToken,
          batch,
        },
      );

      const adAccounts = batchResponses
        .map((resp: any) => (resp.code === 200 ? JSON.parse(resp.body) : null))
        .filter(Boolean);

      allAdAccounts.push(...adAccounts);
    }

    return allAdAccounts;
  }
}
