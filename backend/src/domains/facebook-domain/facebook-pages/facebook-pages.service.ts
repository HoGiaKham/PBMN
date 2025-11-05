import { HttpService } from "@nestjs/axios";
import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { AccountUser } from "src/domains/accounts/entities/account-user.entity";
import { AccountChannel } from "src/domains/channels/entities/account-channel.entity";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import { ChannelWebhookStatusEnum } from "src/domains/channels/types/channel-webhook-status.enum";
import { ChannelSyncStatusEnum } from "src/domains/channels/types/enums/channel-sync-status.enum";
import { GroupChannelChatService } from "src/domains/group-channel-chat/group-channel-chat.service";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { FacebookSyncProducer } from "src/interfaces/queue/producers/facebook-sync.producer";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import {
  FACEBOOK_PAGES_QUERY,
  TTL_DEFAULT,
  TTL_ONE_MINUTE,
} from "src/shared/value-objects/cache.constants";
import {
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_PAGES_ENDPOINT,
  FACEBOOK_PAGES_FIELDS,
  FACEBOOK_WEBHOOK_DEFAULT_FIELDS,
} from "src/shared/value-objects/facebook.constants";
import { In, Repository } from "typeorm";
import { FacebookRequestDto } from "../facebook/dto";
import { FacebookPage } from "../facebook/types/facebook-page.type";
import { FacebookResponse } from "../facebook/types/facebook-response.type";
import { FacebookPageWithStatus } from "./dto/facebook-page-with-status.dto";
import { FacebookWebhookService } from "../facebook-webhook/facebook-webhook.service";

@Injectable()
export class FacebookPagesService {
  private readonly logger = new Logger(FacebookPagesService.name);

  constructor(
    private readonly producer: FacebookSyncProducer,
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    private readonly groupChannelChatService: GroupChannelChatService,
    private readonly facebookWebhookService: FacebookWebhookService,
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
    @InjectRepository(AccountUser)
    private readonly accountUserRepo: Repository<AccountUser>,
  ) {}

  async getPages(
    userId: number,
    dto: FacebookRequestDto,
  ): Promise<FacebookResponse<FacebookPageWithStatus>> {
    try {
      if (!dto.accessToken) throw new NotFoundException("Missing");

      // 🔹 Cache Layer 1: Facebook API Response (TTL dài - 15 phút)
      // Data từ Facebook ít thay đổi (pages list, metadata)
      const fbCacheKey = buildCacheKey(`${FACEBOOK_PAGES_QUERY}:fb-api`, {
        accessToken: dto.accessToken,
        after: dto.after,
      });

      let fbResponse =
        await this.cacheService.get<FacebookResponse<FacebookPage>>(fbCacheKey);

      // Nếu chưa có cache, gọi Facebook API
      if (!fbResponse) {
        const params: Record<string, string | number | string[] | undefined> = {
          access_token: dto.accessToken,
          fields: dto.fields ?? FACEBOOK_PAGES_FIELDS,
          limit: dto.limit ?? FACEBOOK_DEFAULT_LIMIT,
        };

        if (dto.after) params.after = dto.after;
        if (dto.before) params.before = dto.before;

        const { data } = await this.http.axiosRef.get<
          FacebookResponse<FacebookPage>
        >(FACEBOOK_PAGES_ENDPOINT, {
          params,
          headers: { "Cache-Control": "no-store" },
        });

        fbResponse = data;

        // Cache Facebook API response với TTL dài (15 phút = 900s)
        await this.cacheService.set(fbCacheKey, fbResponse, {
          ttlSeconds: TTL_DEFAULT,
          tags: [`${FACEBOOK_PAGES_QUERY}:fb-api`],
        });
      }

      const pages = fbResponse?.data ?? [];
      if (pages.length === 0) {
        return { data: [], paging: fbResponse?.paging };
      }

      const pageIds = pages.map((p) => p.id);

      // 🔹 Cache Layer 2: Database Query (TTL ngắn - 30 giây)
      // Status data thay đổi thường xuyên (connect/disconnect, sync status, webhook)
      const dbCacheKey = buildCacheKey(
        `${FACEBOOK_PAGES_QUERY}:db-status:${userId}`,
        {
          accountId: dto.internalAccountId,
          pageIds: pageIds.sort().join(","), // Sort để cache key nhất quán
        },
      );

      let rows = await this.cacheService.get<
        Array<{
          channelId: number;
          isActive: number;
          providerId: string;
          webhookStatus: ChannelWebhookStatusEnum;
          syncStatus: ChannelSyncStatusEnum;
          lastSyncedAt: Date | null;
        }>
      >(dbCacheKey);

      // Nếu chưa có cache, query database
      if (!rows) {
        const qb = this.accountChannelRepo
          .createQueryBuilder("ac")
          .innerJoin(Channel, "ch", "ch.id = ac.channelId")
          .where("ac.accountId = :accountId", {
            accountId: dto.internalAccountId,
          })
          .andWhere("ch.provider = :provider", {
            provider: ChannelProviderEnum.FACEBOOK,
          })
          .andWhere("ac.userId = :userId", { userId })
          .andWhere("ch.providerId IN (:...pageIds)", { pageIds })
          .select([
            "ac.id AS accountChannelId",
            "ac.isActive AS isActive",
            "ch.syncStatus AS syncStatus",
            "ch.lastSyncedAt AS lastSyncedAt",
            "ch.webhookStatus AS webhookStatus",
            "ch.id AS channelId",
            "ch.providerId AS providerId",
          ]);

        rows = await qb.getRawMany<{
          channelId: number;
          isActive: number;
          providerId: string;
          webhookStatus: ChannelWebhookStatusEnum;
          syncStatus: ChannelSyncStatusEnum;
          lastSyncedAt: Date | null;
        }>();

        // Cache DB query với TTL ngắn (30 giây)
        await this.cacheService.set(dbCacheKey, rows, {
          ttlSeconds: TTL_ONE_MINUTE,
          tags: [
            `${FACEBOOK_PAGES_QUERY}`,
            `${FACEBOOK_PAGES_QUERY}:${userId}`,
          ],
        });
      }

      // 🔹 Merge 2 cache layers thành result cuối cùng (không cache)
      const byProviderId = new Map(rows.map((r) => [r.providerId, r]));

      const annotated: FacebookPageWithStatus[] = pages.map((p) => {
        const hit = byProviderId.get(p.id);
        return {
          ...p,
          channelId: hit?.channelId,
          webhookStatus: hit?.webhookStatus,
          syncStatus: hit?.syncStatus,
          lastSyncedAt: hit?.lastSyncedAt,
          isConnected: hit?.isActive === 1 ? true : false,
          initialConnected: hit?.isActive === 1 ? true : false,
        };
      });

      return { data: annotated, paging: fbResponse?.paging };
    } catch (error) {
      handleFacebookApiError(error);
    }
  }

  async connectPages(
    userId: number,
    accountId: number,
    pages: FacebookPageWithStatus[],
  ): Promise<HttpResult> {
    try {
      // 1. Xóa cache pages theo user để đảm bảo dữ liệu sau khi connect được cập nhật
      await this.cacheService.deleteKeysByTag(
        `${FACEBOOK_PAGES_QUERY}:${userId}`,
      );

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
                accountId,
                providerId: page.id,
                providerName: page.name,
                providerCategory: page.category,
                provider: ChannelProviderEnum.FACEBOOK,
                webhookStatus: ChannelWebhookStatusEnum.INACTIVE,
                syncStatus: ChannelSyncStatusEnum.SYNCING,
              });
              channel = await this.channelRepo.save(newEntity);
              this.logger.log(
                `[ConnectPages] Created new channel for page ${page.id}, channelId=${channel.id}`,
              );
            } else {
              // Update existing channel sync status
              channel.syncStatus = ChannelSyncStatusEnum.SYNCING;
              await this.channelRepo.save(channel);
              this.logger.log(
                `[ConnectPages] Updated channel sync status for page ${page.id}, channelId=${channel.id}`,
              );
            }

            // Kiểm tra accountChannel mapping
            const existingAccountChannel =
              await this.accountChannelRepo.findOne({
                where: {
                  userId,
                  accountId,
                  channelId: channel.id,
                },
              });

            if (existingAccountChannel) {
              existingAccountChannel.isActive = true;
              existingAccountChannel.accessToken = page.access_token;
              existingAccountChannel.tasks = page.tasks;
              existingAccountChannel.businessId = page.business?.id;
              existingAccountChannel.businessName = page.business?.name;
              existingAccountChannel.expiresAt = accountUser.expiresAt;
              await this.accountChannelRepo.save(existingAccountChannel);
              this.logger.log(
                `[ConnectPages] Updated account_channel for page ${page.id}, channelId=${channel.id}`,
              );
            } else {
              await this.accountChannelRepo.insert({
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
              this.logger.log(
                `[ConnectPages] Created new account_channel for page ${page.id}, channelId=${channel.id}`,
              );
            }

            // Trả về thông tin để subscribe webhook và enqueue job
            return {
              pageId: page.id,
              channelId: channel.id,
              accessToken: page.access_token,
              success: true,
            };
          } catch (error) {
            this.logger.error(
              `[ConnectPages] Failed to process page ${page.id}: ${error.message}`,
              error.stack,
            );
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

      if (failedPages.length > 0) {
        this.logger.warn(
          `[ConnectPages] ${failedPages.length} pages failed to connect: ${failedPages.map((p) => p.pageId).join(", ")}`,
        );
      }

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
      this.logger.log(
        `[ConnectPages] Starting batch webhook subscription for ${successfulPages.length} pages`,
      );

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

      this.logger.log(
        `[ConnectPages] Batch webhook subscription completed: ${webhookResults.message}`,
      );

      // 6. Enqueue jobs để đồng bộ conversations cho từng page
      const enqueuedJobs = await Promise.allSettled(
        successfulPages.map((result) => {
          const page = pages.find((p) => p.id === result.pageId);
          if (!page) {
            this.logger.warn(
              `[ConnectPages] Page ${result.pageId} not found for enqueue job`,
            );
            return Promise.resolve(null);
          }

          return this.producer.enqueueConnectPage({
            userId,
            accountId,
            page,
            channelId: result.channelId!,
            accessToken: result.accessToken,
          });
        }),
      );

      const enqueuedCount = enqueuedJobs.filter(
        (j) => j.status === "fulfilled",
      ).length;
      const enqueueFailedCount = enqueuedJobs.filter(
        (j) => j.status === "rejected",
      ).length;

      if (enqueueFailedCount > 0) {
        this.logger.warn(
          `[ConnectPages] ${enqueueFailedCount} jobs failed to enqueue`,
        );
      }

      // 7. Cập nhật sync status cho các pages có webhook error
      const webhookFailedPages = webhookResults.results.filter(
        (r) => !r.success && r.channelId,
      );

      for (const failedWebhook of webhookFailedPages) {
        // Skip if channelId is undefined (additional type guard)
        if (!failedWebhook.channelId) continue;

        try {
          await this.updateSyncStatus(
            userId,
            accountId,
            failedWebhook.channelId,
            ChannelSyncStatusEnum.FAILED,
          );
        } catch (error) {
          this.logger.error(
            `[ConnectPages] Failed to update sync status for channelId=${failedWebhook.channelId}: ${error.message}`,
          );
        }
      }

      return {
        success: true,
        message: `Connected ${successfulPages.length} pages successfully`,
        data: {
          count: successfulPages.length,
          channelIds: successfulPages.map((r) => r.channelId),
          // Mapping pageId -> channelId để frontend có thể update state
          pageChannelMap: successfulPages.map((r) => ({
            pageId: r.pageId,
            channelId: r.channelId,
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
      this.logger.error(
        `[ConnectPages] Critical error in connectPages: ${error.message}`,
        error.stack,
      );

      return {
        success: false,
        message: `Failed to connect pages: ${error.message}`,
      };
    }
  }

  async disconnectPages(
    userId: number,
    accountId: number,
    pages: FacebookPageWithStatus[],
  ): Promise<HttpResult> {
    try {
      // 1. Validate input
      if (!pages?.length) {
        return { success: false, message: "No pages provided" };
      }

      // 2. Clear cache for user's pages
      await this.cacheService.deleteKeysByTag(
        `${FACEBOOK_PAGES_QUERY}:${userId}`,
      );

      // 3. Get channels by providerId (Facebook Page ID)
      const providerIds = pages.map((p) => String(p.id));
      const channels = await this.channelRepo.find({
        select: ["id", "providerId"],
        where: {
          provider: ChannelProviderEnum.FACEBOOK,
          providerId: In(providerIds),
        },
      });

      if (channels.length === 0) {
        this.logger.warn(
          `[DisconnectPages] No matching channels found for providerIds: ${providerIds.join(", ")}`,
        );
        return {
          success: true,
          message: "No matching channels to disconnect",
          data: { affected: 0 },
        };
      }

      // 4. Get account channels to retrieve access tokens
      const channelIds = channels.map((c) => c.id);
      const accountChannels = await this.accountChannelRepo.find({
        where: {
          userId,
          accountId,
          channelId: In(channelIds),
          isActive: true,
        },
        select: ["channelId", "accessToken"],
      });

      // Create map of channelId to accessToken
      const accessTokenMap = new Map(
        accountChannels.map((ac) => [ac.channelId, ac.accessToken]),
      );

      // 5. Check if channels have other active connections
      // Only unsubscribe if no other account is using the channel
      const otherActiveConnections = await this.accountChannelRepo
        .createQueryBuilder("ac")
        .select("ac.channelId")
        .where("ac.channelId IN (:...channelIds)", { channelIds })
        .andWhere("ac.isActive = :isActive", { isActive: true })
        .andWhere("NOT (ac.userId = :userId AND ac.accountId = :accountId)", {
          userId,
          accountId,
        })
        .groupBy("ac.channelId")
        .getRawMany();

      const channelsWithOtherConnections = new Set(
        otherActiveConnections.map((row) => row.ac_channelId),
      );

      this.logger.log(
        `[DisconnectPages] Channels with other active connections: ${Array.from(channelsWithOtherConnections).join(", ") || "none"}`,
      );

      // 6. Prepare pages for batch webhook unsubscription
      // Only include channels that have NO other active connections
      const pagesForUnsubscribe = channels
        .map((channel) => {
          // Skip if other accounts are still using this channel
          if (channelsWithOtherConnections.has(channel.id)) {
            this.logger.log(
              `[DisconnectPages] Skipping webhook unsubscribe for channelId=${channel.id}, pageId=${channel.providerId} - other active connections exist`,
            );
            return null;
          }

          const accessToken = accessTokenMap.get(channel.id);
          if (!accessToken) {
            this.logger.warn(
              `[DisconnectPages] No access token found for channelId=${channel.id}, pageId=${channel.providerId}`,
            );
            return null;
          }
          return {
            id: channel.providerId,
            access_token: accessToken,
            channelId: channel.id,
          };
        })
        .filter((p) => p !== null) as Array<{
        id: string;
        access_token: string;
        channelId: number;
      }>;

      // 7. Batch unsubscribe webhooks (only for channels without other connections)
      if (pagesForUnsubscribe.length > 0) {
        this.logger.log(
          `[DisconnectPages] Starting batch webhook unsubscription for ${pagesForUnsubscribe.length} pages`,
        );

        const webhookResults =
          await this.facebookWebhookService.batchUnsubscribePagesWebhook(
            userId,
            pagesForUnsubscribe,
          );

        this.logger.log(
          `[DisconnectPages] Batch webhook unsubscription completed: ${webhookResults.message}`,
        );
      } else {
        this.logger.warn(
          `[DisconnectPages] No pages to unsubscribe (either no valid tokens or all have other active connections)`,
        );
      }

      // 8. Update account_channel mapping (set inactive)
      const updateResult = await this.accountChannelRepo
        .createQueryBuilder()
        .update(AccountChannel)
        .set({
          isActive: false,
        })
        .where("userId = :userId", { userId })
        .andWhere("accountId = :accountId", { accountId })
        .andWhere("channelId IN (:...channelIds)", { channelIds })
        .execute();

      this.logger.log(
        `[DisconnectPages] Updated ${updateResult.affected ?? 0} account_channel records`,
      );

      // 9. Remove channels from all user's groups
      let groupCleanup;
      try {
        groupCleanup =
          await this.groupChannelChatService.removeChannelsFromAllGroups(
            userId,
            channelIds,
          );
        this.logger.log(
          `[DisconnectPages] Removed channels from groups: ${JSON.stringify(groupCleanup)}`,
        );
      } catch (error) {
        this.logger.error(
          `[DisconnectPages] Failed to remove channels from groups: ${error.message}`,
        );
        groupCleanup = { error: error.message };
      }

      return {
        success: true,
        message: `Disconnected ${channels.length} pages successfully`,
        data: {
          requestedProviderIds: providerIds,
          channelIds,
          affected: updateResult.affected ?? 0,
          groupsCleanup: groupCleanup,
        },
      };
    } catch (error) {
      this.logger.error(
        `[DisconnectPages] Critical error in disconnectPages: ${error.message}`,
        error.stack,
      );

      return {
        success: false,
        message: `Failed to disconnect pages: ${error.message}`,
      };
    }
  }

  /**
   * Update sync status for channel
   */
  async updateSyncStatus(
    userId: number,
    accountId: number,
    channelId: number,
    status: ChannelSyncStatusEnum,
  ): Promise<void> {
    try {
      await this.channelRepo.update(
        { id: channelId },
        {
          syncStatus: status,
          lastSyncedAt: new Date(),
        },
      );
      this.logger.log(
        `[UpdateSyncStatus] Updated sync status for channelId=${channelId} to ${status}`,
      );
    } catch (error) {
      this.logger.error(
        `[UpdateSyncStatus] Failed to update sync status for channelId=${channelId}: ${error.message}`,
      );
      throw error;
    }
  }
}
