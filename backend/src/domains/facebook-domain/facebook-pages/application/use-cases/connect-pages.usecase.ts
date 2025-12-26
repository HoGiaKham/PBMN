import { Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AccountUser } from "src/domains/accounts/domain/entities/account-user.entity";
import { AccountChannel } from "src/domains/channels/domain/entities/account-channel.entity";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/application/shared/types/channel-provider.type";
import { ChannelSyncStatusEnum } from "src/domains/channels/application/shared/types/enums/channel-sync-status.enum";
import { ChannelWebhookStatusEnum } from "src/domains/channels/application/shared/types/channel-webhook-status.enum";
import { IChannelSyncLogRepository } from "src/domains/channels/domain/repositories/channel-sync-log.repository.interface";
import { ChannelSyncLogRepositoryToken } from "src/shared/tokens/di.tokens";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { FacebookSyncProducer } from "src/interfaces/queue/producers/facebook-sync.producer";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { FACEBOOK_PAGES_QUERY } from "src/shared/value-objects/cache.constants";
import { FACEBOOK_WEBHOOK_DEFAULT_FIELDS } from "src/shared/value-objects/facebook.constants";
import { Repository } from "typeorm";
import { FacebookWebhookService } from "../../../facebook-webhook/facebook-webhook.service";
import { FacebookPageWithStatus } from "../dto/facebook-page-with-status.dto";
import { SyncLogStatus } from "src/domains/channels/domain/entities/channel-sync-log.entity";
import { UpdateSyncStatusUseCase } from "./update-sync-status.usecase";
import { UpdateWebhookStatusUseCase } from "./update-webhook-status.usecase";

@Injectable()
export class ConnectPagesUseCase {
  constructor(
    private readonly producer: FacebookSyncProducer,
    private readonly cacheService: CacheService,
    private readonly facebookWebhookService: FacebookWebhookService,
    private readonly updateSyncStatusUseCase: UpdateSyncStatusUseCase,
    private readonly updateWebhookStatusUseCase: UpdateWebhookStatusUseCase,
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
    @InjectRepository(AccountUser)
    private readonly accountUserRepo: Repository<AccountUser>,
    @Inject(ChannelSyncLogRepositoryToken)
    private readonly syncLogRepo: IChannelSyncLogRepository,
  ) { }

  /**
   * Kết nối (connect) danh sách pages do user chọn từ Facebook vào hệ thống nội bộ.
   *
   * @param userId - ID người dùng
   * @param accountId - ID tài khoản nội bộ
   * @param pages - Danh sách pages từ Facebook
   */
  async execute(
    userId: string,
    accountId: string,
    pages: FacebookPageWithStatus[],
  ): Promise<HttpResult> {
    try {
      // 1. Xóa cache pages theo user để đảm bảo dữ liệu sau khi connect được cập nhật
      await this.cacheService.deleteKeysByTag(`${FACEBOOK_PAGES_QUERY}:${userId}`);

      await this.cacheService.deleteKeysByTag(`channel:userId_${userId}`);

      // 2. Kiểm tra đầu vào
      if (!pages?.length) {
        return { success: false, message: "No pages provided" };
      }

      // 3. Lấy accessToken từ bảng account_user
      const accountUser = await this.accountUserRepo.findOne({
        where: { userId, accountId },
      });

      if (!accountUser?.accessToken) {
        return {
          success: false,
          message: "No account access token provided",
        };
      }

      // 4. Xử lý song song từng page - tạo/cập nhật channel và account_channel
      const results = await Promise.all(
        pages.map(async (page) => {
          try {
            // Tìm channel theo providerId
            let channel = await this.channelRepo.findOne({
              where: {
                providerId: page.id,
                provider: ChannelProviderEnum.FACEBOOK,
              },
            });

            // Nếu chưa có → tạo mới channel
            if (!channel) {
              const newEntity = this.channelRepo.create({
                providerId: page.id,
                providerName: page.name,
                providerCategory: page.category,
                provider: ChannelProviderEnum.FACEBOOK,
                webhookStatus: ChannelWebhookStatusEnum.INACTIVE,
                syncStatus: ChannelSyncStatusEnum.NEVER_SYNCED,
              });
              channel = await this.channelRepo.save(newEntity);
            }

            // Kiểm tra accountChannel mapping
            let accountChannel = await this.accountChannelRepo.findOne({
              where: {
                userId,
                accountId,
                channelId: channel.id,
              },
            });

            if (accountChannel) {
              accountChannel.isActive = true;
              accountChannel.accessToken = page.access_token;
              accountChannel.tasks = page.tasks;
              accountChannel.businessId = page.business?.id;
              accountChannel.businessName = page.business?.name;
              accountChannel.expiresAt = accountUser.expiresAt;
              accountChannel =
                await this.accountChannelRepo.save(accountChannel);
            } else {
              const insertResult = await this.accountChannelRepo.insert({
                userId,
                accountId,
                channelId: channel.id,
                accessToken: page.access_token,
                isActive: true,
                tasks: page.tasks,
                businessId: page.business?.id,
                businessName: page.business?.name,
                expiresAt: accountUser.expiresAt,
              });
              // Lấy accountChannel vừa tạo
              accountChannel = await this.accountChannelRepo.findOne({
                where: { id: insertResult.identifiers[0].id },
              });
            }

            // Trả về thông tin để subscribe webhook và enqueue job
            return {
              pageId: page.id,
              channelId: channel.id,
              accountChannelId: accountChannel?.id,
              accessToken: page.access_token,
              success: true,
            };
          } catch (error) {
            return {
              pageId: page.id,
              channelId: undefined,
              accessToken: page.access_token,
              success: false,
              error: error.message,
            };
          }
        }),
      );

      // Lọc ra các pages xử lý thành công
      const successfulPages = results.filter((r) => r.success && r.channelId);
      const failedPages = results.filter((r) => !r.success);

      if (successfulPages.length === 0) {
        return {
          success: false,
          message: "Failed to connect all pages",
          data: {
            count: 0,
            errors: failedPages.map((p) => ({
              pageId: p.pageId,
              error: p.error,
            })),
          },
        };
      }

      // 5. Batch subscribe webhooks cho tất cả pages thành công
      const webhookResults =
        await this.facebookWebhookService.batchSubscribePagesWebhook(
          userId,
          successfulPages.map((p) => ({
            id: p.pageId,
            access_token: p.accessToken,
            channelId: p.channelId,
          })),
          FACEBOOK_WEBHOOK_DEFAULT_FIELDS,
        );

      // 6. Enqueue jobs để đồng bộ conversations cho từng page
      const enqueuedJobs = await Promise.allSettled(
        successfulPages.map(async (result) => {
          const page = pages.find((p) => p.id === result.pageId);
          if (!page) {
            return Promise.resolve(null);
          }

          const syncLog = await this.syncLogRepo.create({
            channelId: result.channelId!,
            accountId,
            status: SyncLogStatus.QUEUED,
            message: "Đang chờ đồng bộ",
            messages: ["Đang chờ đồng bộ"],
            startedAt: new Date(),
            successCount: 0,
            failedCount: 0,
          });

          const job = await this.producer.enqueueConnectPage({
            userId,
            accountId,
            page,
            channelId: result.channelId!,
            accessToken: result.accessToken,
            syncLogId: syncLog.id,
          });

          await this.updateSyncStatusUseCase.execute({
            channelId: result.channelId!,
            status: ChannelSyncStatusEnum.QUEUED,
            userId,
            pageId: page.id,
            notify: true,
            updateLastSyncedAt: false,
          });

          return job;
        }),
      );

      const enqueuedCount = enqueuedJobs.filter(
        (j) => j.status === "fulfilled",
      ).length;

      // 7. Cập nhật sync status cho các pages có webhook error
      const webhookFailedPages = webhookResults.results.filter(
        (r) => !r.success && r.channelId,
      );

      for (const failedWebhook of webhookFailedPages) {
        // Skip if channelId is undefined (additional type guard)
        if (!failedWebhook.channelId) continue;

        try {
          await this.updateWebhookStatusUseCase.execute(
            failedWebhook.channelId,
            ChannelWebhookStatusEnum.ERROR,
          );
        } catch {
          continue;
        }
      }

      return {
        success: true,
        message: `Connected ${successfulPages.length} pages successfully`,
        data: {
          count: successfulPages.length,
          channelIds: successfulPages.map((r) => r.channelId),
          // Mapping pageId -> channelId và accountChannelId để frontend có thể update state
          pageChannelMap: successfulPages.map((r) => ({
            pageId: r.pageId,
            channelId: r.channelId,
            accountChannelId: r.accountChannelId,
          })),
          webhookStatus: {
            success: webhookResults.results.filter((r) => r.success).length,
            failed: webhookResults.results.filter((r) => !r.success).length,
          },
          jobsEnqueued: enqueuedCount,
          failed: failedPages.length,
        },
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to connect pages: ${error.message}`,
      };
    }
  }
}
