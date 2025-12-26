import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AccountChannel } from "src/domains/channels/domain/entities/account-channel.entity";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/application/shared/types/channel-provider.type";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { FACEBOOK_PAGES_QUERY } from "src/shared/value-objects/cache.constants";
import { In, Repository } from "typeorm";
import { FacebookWebhookService } from "../../../facebook-webhook/facebook-webhook.service";
import { FacebookPageWithStatus } from "../dto/facebook-page-with-status.dto";
import { RemoveChannelsFromAllGroupsUseCase } from "src/domains/group-channel-chat/application/use-cases/remove-channels-from-all-groups.usecase";

@Injectable()
export class DisconnectPagesUseCase {
  constructor(
    private readonly cacheService: CacheService,
    private readonly removeChannelsFromAllGroupsUseCase: RemoveChannelsFromAllGroupsUseCase,
    private readonly facebookWebhookService: FacebookWebhookService,
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
  ) { }

  /**
   * Ngắt kết nối (disconnect) danh sách pages.
   *
   * @param userId - ID người dùng
   * @param accountId - ID tài khoản nội bộ
   * @param pages - Danh sách pages cần ngắt kết nối
   */
  async execute(
    userId: string,
    accountId: string,
    pages: FacebookPageWithStatus[],
  ): Promise<HttpResult> {
    try {
      // 1. Validate input
      if (!pages?.length) {
        return { success: false, message: "No pages provided" };
      }

      // 2. Clear cache for user's pages
      await this.cacheService.deleteKeysByTag(`${FACEBOOK_PAGES_QUERY}:${userId}`);

      await this.cacheService.deleteKeysByTag(`channel:userId_${userId}`);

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
        otherActiveConnections.map((row) => row.ac_channel_id),
      );

      // 6. Prepare pages for batch webhook unsubscription
      // Only include channels that have NO other active connections
      const pagesForUnsubscribe = channels
        .map((channel) => {
          // Skip if other accounts are still using this channel
          if (channelsWithOtherConnections.has(channel.id)) {
            return null;
          }

          const accessToken = accessTokenMap.get(channel.id);
          if (!accessToken) {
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
          channelId: string;
        }>;

      // 7. Batch unsubscribe webhooks (only for channels without other connections)
      if (pagesForUnsubscribe.length > 0) {
        await this.facebookWebhookService.batchUnsubscribePagesWebhook(
          userId,
          pagesForUnsubscribe,
        );
      }

      // 8. Update account_channel mapping (set inactive)
      const updateResult = await this.accountChannelRepo
        .createQueryBuilder()
        .update(AccountChannel)
        .set({ isActive: false, roles: [] })
        .where("userId = :userId", { userId })
        .andWhere("accountId = :accountId", { accountId })
        .andWhere("channelId IN (:...channelIds)", { channelIds })
        .execute();

      // 9. Remove channels from all user's groups
      let groupCleanup;
      try {
        groupCleanup = await this.removeChannelsFromAllGroupsUseCase.execute(
          userId,
          channelIds,
        );
      } catch (error) {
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
      return {
        success: false,
        message: `Failed to disconnect pages: ${error.message}`,
      };
    }
  }
}
