import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { ChannelsService } from "src/domains/channels/channels.service";
import { CreateOrUpdateChannelDto } from "src/domains/channels/dto/create-or-update-channel.dto";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import { FacebookPage } from "src/domains/facebook-domain/facebook/types/facebook-page.type";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { SyncAccountJob } from "../../../interfaces/facebook-sync-jobs";
import { IJobHandler } from "../../../interfaces/job-handler.interface";
import { AdChannelsService } from "src/domains/channels/ad-channels.service";
import { CreateOrUpdateAdChannelDto } from "src/domains/channels/dto/create-or-update-ad-channel.dto";
import { FacebookAdAccount } from "src/domains/facebook-domain/facebook/types";
import { AdChannelProviderEnum } from "src/domains/channels/types/ad-channel-provider.type";

@Injectable()
export class FacebookSyncAccountHandler implements IJobHandler<SyncAccountJob> {
  private readonly logger = new Logger(FacebookSyncAccountHandler.name);
  readonly key = JOBS.SYNC_ACCOUNT;

  constructor(
    private readonly http: HttpService,
    private readonly channelService: ChannelsService,
    private readonly adChannelService: AdChannelsService,
  ) { }

  async handle(job: Job<SyncAccountJob>) {
    const { accountId, accessToken, userId, expiresAt } = job.data;

    await Promise.allSettled([
      this.syncChannels(userId, accountId, accessToken, expiresAt),
      this.syncAdChannels(userId, accountId, accessToken),
    ]);

    return { ok: true };
  }

  private async syncChannels(
    userId: number,
    accountId: number,
    accessToken: string,
    expiresAt: Date,
  ) {
    const existingChannels = await this.channelService.getAll(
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
    console.log(channels);
    
    if (channels.length > 0) {
      await this.channelService.createOrUpdateMany(channels);
    }
  }

  private async syncAdChannels(
    userId: number,
    accountId: number,
    accessToken: string,
  ) {
    const existingAdChannels = await this.adChannelService.getAll(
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
      await this.adChannelService.createOrUpdateMany(accounts);
    }
  }

  private mapFacebookAccountsToAdChannels(
    userId: number,
    accountId: number,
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
    userId: number,
    accountId: number,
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
