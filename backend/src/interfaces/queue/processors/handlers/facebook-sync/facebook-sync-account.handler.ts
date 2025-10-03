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

@Injectable()
export class FacebookSyncAccountHandler implements IJobHandler<SyncAccountJob> {
  private readonly logger = new Logger(FacebookSyncAccountHandler.name);
  readonly key = JOBS.SYNC_ACCOUNT;

  constructor(
    private readonly http: HttpService,
    private readonly channelService: ChannelsService,
  ) {}

  async handle(job: Job<SyncAccountJob>) {
    const { accountId, accessToken, userId } = job.data;

    try {
      // 1️⃣ Lấy danh sách channel hiện có
      const existingChannels = await this.channelService.getAll(
        userId,
        accountId,
        true,
      );

      const ids = existingChannels.map((item) => item.providerId);

      // 2️⃣ Gọi Graph API để lấy thông tin page theo ids
      const pagesData = await this.fetchPagesByIds.call(this, ids, accessToken);
      this.logger.log(`✅ Lấy được ${pagesData.length} pages`);

      // 3️⃣ Map pages → DTO phù hợp với Channel
      const channels = this.mapFacebookPagesToChannels(
        userId,
        accountId,
        pagesData,
      );

      // 4️⃣ Gọi service để tạo hoặc cập nhật nhiều channel 1 lúc
      if (channels.length > 0) {
        await this.channelService.createOrUpdateMany(channels);
        this.logger.log(`✅ Đã create/update ${channels.length} channels`);
      }

      return { ok: true, accountId };
    } catch {
      return { ok: false, accountId };
    }
  }

  mapFacebookPagesToChannels(
    userId: number,
    accountId: number,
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
    }));
  }

  async fetchPagesByIds(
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
}
