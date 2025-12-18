import { Injectable } from "@nestjs/common";
import { IJobHandler } from "../../../interfaces/job-handler.interface";
import { Job } from "bullmq";
import { SyncCampaignsJob } from "../../../interfaces/facebook-sync-jobs";
import { JOBS } from "src/shared/value-objects/queue.constants";
import {
  FACEBOOK_CAMPAIGN_INSIGHTS_FIELDS,
  FACEBOOK_CAMPAIGNS_FIELDS,
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
} from "src/shared/value-objects/facebook.constants";
import { HttpService } from "@nestjs/axios";
import { FacebookResponse } from "src/domains/facebook-domain/facebook/types/facebook-response.type";
import { FacebookCampaign } from "src/domains/facebook-domain/facebook/types/facebook-campaign.type";
import { ChannelProviderEnum } from "src/domains/channels/application/shared/types/channel-provider.type";
import { InjectRepository } from "@nestjs/typeorm";
import { AdCampaign } from "src/domains/facebook-domain/facebook-campaigns/entities/ad-campaigns.entity";
import { Repository } from "typeorm";
import { AdCampaignInsightDaily } from "src/domains/facebook-domain/facebook-campaigns/entities/ad-campaign-insight-daily.entity";

const INSIGHT_DATE_PRESET = process.env.FB_INSIGHT_DATE_PRESET || "today"; // insight ngay hiện tại

@Injectable()
export class FacebookSyncCampaignsHandler
  implements IJobHandler<SyncCampaignsJob>
{
  readonly key = JOBS.SYNC_CAMPAIGNS;
  constructor(
    private readonly http: HttpService,
    @InjectRepository(AdCampaign)
    private readonly adCampaignRepo: Repository<AdCampaign>,
    @InjectRepository(AdCampaignInsightDaily)
    private readonly insightDailyRepo: Repository<AdCampaignInsightDaily>,
  ) {}

  async handle(job: Job<SyncCampaignsJob>) {
    const { userId, accountId, channelId, providerChannelId, accessToken } =
      job.data;

    await job.updateProgress({
      userId,
      accountId,
      adAccountId: providerChannelId,
      step: "fetch:start",
      pct: 5,
    });

    // Gọi /campaigns và mở rộng insights theo NGÀY ngay trong fields
    // Thêm campaign_id, date_start, date_stop để mapping chuẩn
    const fields =
      `${FACEBOOK_CAMPAIGNS_FIELDS},` +
      `insights.time_increment(1).date_preset(${INSIGHT_DATE_PRESET}){${FACEBOOK_CAMPAIGN_INSIGHTS_FIELDS}}`;

    const baseUrl = `${FACEBOOK_GRAPH_API_URL}/${providerChannelId}/campaigns`;
    let nextUrl: string | null = baseUrl;
    let params: Record<string, any> = {
      access_token: accessToken,
      fields,
      limit: FACEBOOK_DEFAULT_LIMIT,
    };

    const campaignRows: Partial<AdCampaign>[] = [];
    const dailyRows: Partial<AdCampaignInsightDaily>[] = [];

    const BATCH = 500;
    let page = 0;

    while (nextUrl) {
      page++;
      const resp = await this.http.axiosRef.get<
        FacebookResponse<FacebookCampaign>
      >(nextUrl, {
        params,
        timeout: 20000,
      });

      const data = resp.data as { data: any[]; paging?: { next?: string } };
      const items = data?.data ?? [];

      for (const c of items) {
        // 1) Gom dữ liệu CAMPAIGN
        campaignRows.push({
          adChannelId: channelId,
          provider: ChannelProviderEnum.FACEBOOK_AD,
          providerId: c.id,
          name: c.name ?? null,
          status: c.status ?? c.effective_status ?? null,
          objective: c.objective ?? null,
        });

        // 2) Gom INSIGHT DAILY từ subfield insights (nếu có)
        const insightList: any[] = c?.insights?.data ?? [];
        for (const r of insightList) {
          dailyRows.push({
            adChannelId: channelId,
            provider: ChannelProviderEnum.FACEBOOK_AD,
            campaignProviderId: r.campaign_id || c.id,
            date: r.date_start, // time_increment=1 => date_start == date_stop
            impressions: r.impressions ? Number(r.impressions) : 0,
            reach: r.reach ? Number(r.reach) : 0,
            clicks: r.clicks ? Number(r.clicks) : 0,
            inlineLinkClicks: r.inline_link_clicks
              ? Number(r.inline_link_clicks)
              : 0,
            spend: r.spend ?? "0",
            cpc: r.cpc ?? null,
            cpm: r.cpm ?? null,
            ctr: r.ctr ?? null,
            actions: r.actions ?? null,
            actionValues: r.action_values ?? null,
            purchaseRoas: r.purchase_roas ?? null,
            raw: null, // hoặc r nếu muốn giữ bản đầy đủ
          });
        }
      }

      await job.updateProgress({
        userId,
        accountId,
        adAccountId: providerChannelId,
        step: "fetch:page",
        pct: Math.min(80, 5 + page * 10),
        page,
        pageSize: items.length,
        totalCampaigns: campaignRows.length,
        totalInsightRows: dailyRows.length,
      });

      // Phân trang
      if (data?.paging?.next) {
        const u = new URL(data.paging.next);
        nextUrl = `${u.origin}${u.pathname}`;
        // giữ lại token & fields vì paging.next có thể thiếu
        params = {
          ...Object.fromEntries(u.searchParams.entries()),
          access_token: accessToken,
          fields,
        };
      } else {
        nextUrl = null;
      }
    }

    // === LƯU DB: CAMPAIGNS ===
    for (let i = 0; i < campaignRows.length; i += BATCH) {
      const slice = campaignRows.slice(i, i + BATCH); // PHẢI chứa: adChannelId, provider, providerId
      await this.adCampaignRepo
        .createQueryBuilder()
        .insert()
        .into(AdCampaign)
        .values(slice)
        .orUpdate(
          ["name", "status", "objective", "raw", "updatedAt"], // cột sẽ UPDATE khi trùng
          ["provider", "providerId", "adChannelId"], // cột gây xung đột (UNIQUE)
        )
        .updateEntity(false) // KHÓA LỖI: đừng cố update entity in-memory
        .execute();
    }
    await job.updateProgress({
      userId,
      accountId,
      adAccountId: providerChannelId,
      step: "save:campaigns",
      pct: 90,
    });

    // === LƯU DB: INSIGHTS DAILY ===

    for (let i = 0; i < dailyRows.length; i += BATCH) {
      const slice = dailyRows.slice(i, i + BATCH); // PHẢI có: provider, adChannelId, campaignProviderId, date

      await this.insightDailyRepo
        .createQueryBuilder()
        .insert()
        .into(AdCampaignInsightDaily)
        .values(slice)
        .orUpdate(
          [
            // các cột sẽ UPDATE khi trùng unique
            "impressions",
            "reach",
            "clicks",
            "inlineLinkClicks", // chú ý: dùng tên property, TypeORM tự map sang inline_link_clicks
            "spend",
            "cpc",
            "cpm",
            "ctr",
            "actions",
            "actionValues",
            "purchaseRoas",
            "raw",
            "updatedAt",
          ],
          [
            // các cột gây xung đột (UNIQUE KEY)
            "provider",
            "adChannelId",
            "campaignProviderId",
            "date",
          ],
        )
        .updateEntity(false) // quan trọng: không cố “update entity in-memory” → hết lỗi id
        .execute();
    }

    await job.updateProgress({
      userId,
      accountId,
      adAccountId: providerChannelId,
      step: "save:insights",
      pct: 99,
    });

    await job.updateProgress({
      userId,
      accountId,
      adAccountId: providerChannelId,
      step: "done",
      pct: 100,
    });

    return {
      ok: true,
      channelId,
      adAccountId: providerChannelId,
      campaigns: campaignRows.length,
      insightsDaily: dailyRows.length,
    };
  }
}
