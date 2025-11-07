import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Job } from "bullmq";
import { AccountAdChannel } from "src/domains/channels/entities/account-ad-channel.entity";
import { AdChannel } from "src/domains/channels/entities/ad-channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import { ReportAdSpend } from "src/domains/report/entities/report-ad-spend.entity";
import { AccountUser } from "src/domains/accounts/entities/account-user.entity";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { Repository } from "typeorm";
import { IJobHandler } from "../../../interfaces/job-handler.interface";

type SpendRecordInput = {
  adChannelId: number;
  spend: number;
  dateStart: Date;
  dateStop: Date;
};

@Injectable()
export class ReportAutomationHandler implements IJobHandler<any> {
  private readonly logger = new Logger(ReportAutomationHandler.name);
  readonly key = JOBS.REPORT_AUTOMATION;

  constructor(
    private readonly http: HttpService,
    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,
    @InjectRepository(AccountAdChannel)
    private readonly accountAdChannelRepo: Repository<AccountAdChannel>,
    @InjectRepository(ReportAdSpend)
    private readonly reportAdSpendRepo: Repository<ReportAdSpend>,
  ) { }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async handle(_job: Job) {
    // Sử dụng QueryBuilder để filter trực tiếp trong WHERE clause
    const queryResult = await this.adChannelRepo
      .createQueryBuilder("adChannel")
      .innerJoin("adChannel.accountAdChannels", "accountAdChannel")
      .innerJoin(AccountUser, "accountUser", "accountUser.accountId = accountAdChannel.accountId AND accountUser.userId = accountAdChannel.userId")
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
        adChannelId: number;
        tokenExpiresAt?: Date;
      }>
    >();

    for (const row of queryResult) {
      const accessToken = row.accountAdChannel_accessToken;
      if (!groupedByToken.has(accessToken)) {
        groupedByToken.set(accessToken, []);
      }
      groupedByToken.get(accessToken)!.push({
        adProviderId: row.adChannel_adProviderId,
        accessToken: row.accountAdChannel_accessToken,
        adChannelId: row.adChannel_id,
        tokenExpiresAt: row.accountUser_expiresAt,
      });
    }

    const results: any[] = [];
    const errors: Array<{ adProviderId: string; error: string }> = [];
    const BATCH_SIZE = 50; // Facebook Batch API limit

    // Xử lý từng nhóm accessToken
    let tokenGroupIndex = 0;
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
              relative_url: `${account.adProviderId}/insights?fields=spend,date_start,date_stop&date_preset=last_30d&time_increment=1`,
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
                        const upsertData = {
                          adChannelId: account.adChannelId,
                          spend: parseFloat(insight.spend) || 0,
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

                  results.push({
                    adProviderId: account.adProviderId,
                    adChannelId: account.adChannelId,
                    data: insightsData,
                  });
                } catch (parseError: any) {
                  errors.push({
                    adProviderId: account.adProviderId,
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
                  error: errorMsg,
                });
              }
            });

            if (spendRecordMap.size > 0) {
              await this.saveSpendRecords(Array.from(spendRecordMap.values()));
            }
          }
        } catch (error: any) {
          chunk.forEach((account) => {
            errors.push({
              adProviderId: account.adProviderId,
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

    // Tổng kết kết quả
    const successCount = results.length;
    const errorCount = errors.length;

    this.logger.log(
      `Report generation completed: ${successCount} success, ${errorCount} errors out of ${queryResult.length} total accounts across ${groupedByToken.size} token groups`,
    );

    if (errorCount > 0) {
      this.logger.warn(
        `Failed to fetch insights for ${errorCount} ad accounts. First 10 errors:`,
        errors.slice(0, 10),
      );
    }

    return {
      ok: true,
      successCount,
      errorCount,
    };
  }

  private buildSpendKey(adChannelId: number, dateStart: Date, dateStop: Date): string {
    return `${adChannelId}-${dateStart.getTime()}-${dateStop.getTime()}`;
  }

  private async saveSpendRecords(records: SpendRecordInput[]): Promise<void> {
    if (records.length === 0) {
      return;
    }

    const whereConditions = records.map((record) => ({
      adChannelId: record.adChannelId,
      dateStart: record.dateStart,
      dateStop: record.dateStop,
    }));

    const existingRecords = await this.reportAdSpendRepo.find({ where: whereConditions });

    const existingMap = new Map<string, ReportAdSpend>(
      existingRecords.map((item) => [
        this.buildSpendKey(item.adChannelId, item.dateStart, item.dateStop),
        item,
      ]),
    );

    const entities = records.map((record) => {
      const key = this.buildSpendKey(record.adChannelId, record.dateStart, record.dateStop);
      const existing = existingMap.get(key);

      if (existing) {
        return this.reportAdSpendRepo.merge(existing, {
          spend: record.spend,
        });
      }

      return this.reportAdSpendRepo.create(record);
    });

    await this.reportAdSpendRepo.save(entities);
  }
}
