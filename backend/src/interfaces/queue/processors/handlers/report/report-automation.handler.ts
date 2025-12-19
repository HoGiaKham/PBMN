import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Job } from "bullmq";
import { AccountUser } from "src/domains/accounts/domain/entities/account-user.entity";
import { AdChannel } from "src/domains/channels/domain/entities/ad-channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/application/shared/types/channel-provider.type";
import { NotificationStatus } from "src/domains/notifications/application/enums/notification-status.enum";
import { NotificationType } from "src/domains/notifications/application/enums/notification-type.enum";
import { ReportAdSpend } from "src/domains/report/domain/entities/report-ad-spend.entity";
import { GetWebhookLogByIdUseCase } from "src/domains/webhook/application/use-cases/get-webhook-log-by-id.usecase";
import { UpdateWebhookLogUseCase } from "src/domains/webhook/application/use-cases/update-webhook-log.usecase";
import { DefaultJob } from "src/interfaces/queue/interfaces/default-job";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { NotificationPayload } from "src/shared/types/notification.type";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { Repository } from "typeorm";
import { IJobHandler } from "../../../interfaces/job-handler.interface";

type SpendRecordInput = {
  adChannelId: string;
  spend: number;
  messaging: number;
  initiateCheckout: number;
  purchase: number;
  dateStart: Date;
  dateStop: Date;
};

@Injectable()
export class ReportAutomationHandler implements IJobHandler<DefaultJob> {
  private readonly logger = new Logger(ReportAutomationHandler.name);
  readonly key = JOBS.REPORT_AUTOMATION;

  constructor(
    private readonly http: HttpService,
    private readonly notificationGateway: NotificationGateway,
    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,
    @InjectRepository(ReportAdSpend)
    private readonly reportAdSpendRepo: Repository<ReportAdSpend>,
  ) {}

  async handle(_job: Job<DefaultJob>) {
    const { data } = _job;
    const { trigger, userId } = data;

    // Sử dụng QueryBuilder để filter trực tiếp trong WHERE clause
    const queryResult: {
      adChannel_id: string;
      adChannel_ad_provider_id: string;
      accountAdChannel_access_token: string;
      accountUser_expires_at: Date;
    }[] = await this.adChannelRepo
      .createQueryBuilder("adChannel")
      .innerJoin("adChannel.accountAdChannels", "accountAdChannel")
      .innerJoin(
        AccountUser,
        "accountUser",
        "accountUser.accountId = accountAdChannel.accountId AND accountUser.userId = accountAdChannel.userId",
      )
      .select([
        "adChannel.id",
        "adChannel.adProviderId",
        "accountAdChannel.accessToken",
        "accountUser.expiresAt",
      ])
      .where("adChannel.provider = :provider", {
        provider: ChannelProviderEnum.FACEBOOK_AD,
      })
      .andWhere("accountAdChannel.isActive = :isActive", { isActive: true })
      .andWhere("accountAdChannel.accessToken IS NOT NULL")
      .andWhere("accountAdChannel.accessToken != ''")
      .andWhere("adChannel.adProviderId IS NOT NULL")
      .andWhere("adChannel.adProviderId != ''")
      .getRawMany();

    if (queryResult.length === 0) {
      this.logger.warn("No valid ad accounts found with access tokens");
      return {
        ok: true,
      };
    }

    // Group theo accessToken trực tiếp từ raw data
    const groupedByToken = new Map<
      string,
      Array<{
        adProviderId: string;
        accessToken: string;
        adChannelId: string;
        tokenExpiresAt?: Date;
      }>
    >();

    for (const row of queryResult) {
      const accessToken = row.accountAdChannel_access_token;
      if (!groupedByToken.has(accessToken)) {
        groupedByToken.set(accessToken, []);
      }

      groupedByToken.get(accessToken)!.push({
        adProviderId: row.adChannel_ad_provider_id,
        accessToken: row.accountAdChannel_access_token,
        adChannelId: String(row.adChannel_id),
        tokenExpiresAt: row.accountUser_expires_at,
      });
    }

    let successCount = 0;
    let totalSpendRecords = 0;
    const errors: Array<{
      adProviderId: string;
      adChannelId: string;
      error: string;
    }> = [];
    const BATCH_SIZE = 50; // Facebook Batch API limit

    // Xử lý từng nhóm accessToken
    let tokenGroupIndex = 0;

    // Tạo time_range 7 ngày gần nhất (bao gồm hôm nay)
    const today = new Date();
    const since = new Date();
    since.setDate(today.getDate() - 7);
    const sinceStr = since.toISOString().split("T")[0];
    const untilStr = today.toISOString().split("T")[0];
    const insightPath = `insights?fields=spend,actions,date_start,date_stop&time_range[since]=${sinceStr}&time_range[until]=${untilStr}&time_increment=1`;

    // const sinceStr = '2025-11-05';
    // const untilStr = '2025-11-05';
    // insightPath = `insights?fields=spend,date_start,date_stop&time_range[since]=${sinceStr}&time_range[until]=${untilStr}&time_increment=1`;

    for (const [accessToken, accounts] of groupedByToken.entries()) {
      tokenGroupIndex++;

      // Chia accounts trong group này thành chunks
      for (let i = 0; i < accounts.length; i += BATCH_SIZE) {
        const chunk = accounts.slice(i, i + BATCH_SIZE);

        try {
          // Đảm bảo adProviderId có format act_ prefix
          const batchPayload = chunk.map((account) => {
            return {
              method: "GET",
              relative_url: `${account.adProviderId}/${insightPath}`,
            };
          });

          const { data } = await this.http.axiosRef.post(
            FACEBOOK_GRAPH_API_URL,
            { batch: batchPayload },
            {
              params: { access_token: accessToken },
              headers: { "Cache-Control": "no-store" },
            },
          );

          // Xử lý response từ batch API và lưu/cập nhật vào database
          if (Array.isArray(data)) {
            const spendRecordMap = new Map<string, SpendRecordInput>();

            data.forEach((item: any, index: number) => {
              const account = chunk[index];
              if (item.code === 200 && item.body) {
                try {
                  // Facebook Batch API có thể trả về body là string hoặc object
                  const insightsData =
                    typeof item.body === "string"
                      ? JSON.parse(item.body)
                      : item.body;

                  // Xử lý từng insight record
                  const insightsArray = insightsData?.data || [];
                  if (insightsArray.length > 0) {
                    for (const insight of insightsArray) {
                      if (
                        insight.spend &&
                        insight.date_start &&
                        insight.date_stop
                      ) {
                        let messaging: number | undefined = undefined;
                        let initiateCheckout: number | undefined = undefined;
                        let purchase: number | undefined = undefined;

                        if (insight.actions && insight.actions.length > 0) {
                          for (const action of insight.actions) {
                            if (
                              action.action_type ===
                              "onsite_conversion.messaging_conversation_started_7d"
                            ) {
                              messaging = parseFloat(action.value) || 0;
                            } else if (
                              action.action_type === "omni_initiated_checkout"
                            ) {
                              initiateCheckout = parseFloat(action.value) || 0;
                            } else if (
                              action.action_type ===
                              "onsite_conversion.initiate_checkout"
                            ) {
                              initiateCheckout =
                                initiateCheckout !== undefined
                                  ? initiateCheckout
                                  : parseFloat(action.value);
                            } else if (action.action_type === "omni_purchase") {
                              purchase = parseFloat(action.value) || 0;
                            } else if (
                              action.action_type ===
                              "onsite_conversion.purchase"
                            ) {
                              purchase =
                                purchase !== undefined
                                  ? purchase
                                  : parseFloat(action.value);
                            }
                          }
                        }

                        const upsertData = {
                          adChannelId: account.adChannelId,
                          spend: parseFloat(insight.spend) || 0,
                          messaging: messaging || 0,
                          initiateCheckout: initiateCheckout || 0,
                          purchase: purchase || 0,
                          dateStart: new Date(insight.date_start),
                          dateStop: new Date(insight.date_stop),
                        };
                        const key = this.buildSpendKey(
                          upsertData.adChannelId,
                          upsertData.dateStart,
                          upsertData.dateStop,
                        );

                        spendRecordMap.set(key, upsertData);
                      }
                    }
                  }

                  successCount++;
                } catch (parseError: any) {
                  errors.push({
                    adProviderId: account.adProviderId,
                    adChannelId: account.adChannelId,
                    error: `Failed to parse response: ${parseError?.message || "Unknown parsing error"}`,
                  });
                }
              } else {
                let errorMsg = `HTTP ${item.code}: Unknown error`;
                try {
                  const errorBody =
                    typeof item.body === "string"
                      ? JSON.parse(item.body || "{}")
                      : item.body || {};
                  const errorMessage =
                    errorBody?.error?.message || JSON.stringify(errorBody);
                  errorMsg = `HTTP ${item.code}: ${errorMessage}`;
                } catch {
                  errorMsg = `HTTP ${item.code}: ${item.body || "Unknown error"}`;
                }
                errors.push({
                  adProviderId: account.adProviderId,
                  adChannelId: account.adChannelId,
                  error: errorMsg,
                });
              }
            });

            if (spendRecordMap.size > 0) {
              const records = Array.from(spendRecordMap.values());
              await this.upsertSpendRecords(records);
              totalSpendRecords += records.length;
            }
          }
        } catch (error: any) {
          chunk.forEach((account) => {
            errors.push({
              adProviderId: account.adProviderId,
              adChannelId: account.adChannelId,
              error: error.message || "Unknown error",
            });
          });
        }

        // Thêm delay nhỏ giữa các batch để tránh rate limit
        if (i + BATCH_SIZE < accounts.length) {
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
      }

      // Thêm delay giữa các token groups
      if (tokenGroupIndex < groupedByToken.size) {
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    }

    this.logger.log(
      `Report automation completed | tokens=${groupedByToken.size} | accounts=${queryResult.length} | spend_records=${totalSpendRecords} | successes=${successCount} | errors=${errors.length}`,
    );

    if (errors.length > 0) {
      this.logger.warn("First 5 errors", errors.slice(0, 5));
    }

    if (trigger === "manually" && userId) {
      this.notificationGateway.notifyUser(userId, {
        type: NotificationType.SYSTEM,
        status: NotificationStatus.SUCCESS,
        title: "Cập nhật chi phí quảng cáo thành công",
        content: "Tải lại trang để xem dữ liệu mới nhất",
      } as NotificationPayload);
    }

    return {
      ok: true,
      successCount,
      errorCount: errors.length,
      spendRecords: totalSpendRecords,
    };
  }

  private buildSpendKey(
    adChannelId: string,
    dateStart: Date,
    dateStop: Date,
  ): string {
    return `${adChannelId}-${dateStart.getTime()}-${dateStop.getTime()}`;
  }

  private async upsertSpendRecords(records: SpendRecordInput[]): Promise<void> {
    if (records.length === 0) {
      return;
    }
    await this.reportAdSpendRepo.upsert(records, [
      "adChannelId",
      "dateStart",
      "dateStop",
    ]);
  }
}
