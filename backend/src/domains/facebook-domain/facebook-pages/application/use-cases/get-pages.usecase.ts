import { HttpService } from "@nestjs/axios";
import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { AccountChannelRole } from "src/domains/channels/application/shared/types/enums/account-channel-role.enum";
import { ChannelProviderEnum } from "src/domains/channels/application/shared/types/channel-provider.type";
import { ChannelSyncStatusEnum } from "src/domains/channels/application/shared/types/enums/channel-sync-status.enum";
import { ChannelWebhookStatusEnum } from "src/domains/channels/application/shared/types/channel-webhook-status.enum";
import { AccountChannel } from "src/domains/channels/domain/entities/account-channel.entity";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { CacheService } from "src/infrastructure/cache/cache.service";
import {
  FACEBOOK_PAGES_QUERY,
  TTL_DEFAULT,
  TTL_ONE_MINUTE,
} from "src/shared/value-objects/cache.constants";
import {
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_PAGES_ENDPOINT,
  FACEBOOK_PAGES_FIELDS,
} from "src/shared/value-objects/facebook.constants";
import { Repository } from "typeorm";
import { FacebookRequestDto } from "../../../facebook/dto";
import { FacebookPage } from "../../../facebook/types/facebook-page.type";
import { FacebookResponse } from "../../../facebook/types/facebook-response.type";
import { FacebookPageWithStatus } from "../dto/facebook-page-with-status.dto";

@Injectable()
export class GetPagesUseCase {
  constructor(
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
  ) {}

  /**
   * Lấy danh sách Fanpage mà người dùng có quyền quản lý từ Facebook.
   *
   * @param userId - ID người dùng
   * @param dto - DTO chứa accessToken và các tham số query
   * @returns Danh sách pages với trạng thái kết nối
   */
  async execute(
    userId: string,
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
        const params: Record<string, string | number | string[] | undefined> =
          {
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
          channel_id: string;
          is_active: boolean;
          provider_id: string;
          webhook_status: ChannelWebhookStatusEnum;
          sync_status: ChannelSyncStatusEnum;
          last_synced_at: Date | null;
          account_channel_id: string;
          roles: AccountChannelRole[];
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
            "ac.id AS account_channel_id",
            "ac.isActive AS is_active",
            "ch.syncStatus AS sync_status",
            "ch.lastSyncedAt AS last_synced_at",
            "ch.webhookStatus AS webhook_status",
            "ch.id AS channel_id",
            "ch.providerId AS provider_id",
            "ac.roles AS roles",
          ]);

        rows = await qb.getRawMany<{
          channel_id: string;
          is_active: boolean;
          provider_id: string;
          webhook_status: ChannelWebhookStatusEnum;
          sync_status: ChannelSyncStatusEnum;
          last_synced_at: Date | null;
          account_channel_id: string;
          roles: AccountChannelRole[];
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
      const byProviderId = new Map(rows.map((r) => [r.provider_id, r]));

      const annotated: FacebookPageWithStatus[] = pages.map((p) => {
        const hit = byProviderId.get(p.id);
        return {
          ...p,
          channelId: hit?.channel_id,
          webhookStatus: hit?.webhook_status,
          syncStatus: hit?.sync_status,
          lastSyncedAt: hit?.last_synced_at,
          isConnected: hit?.is_active,
          initialConnected: hit?.is_active,
          accountChannelId: hit?.account_channel_id,
          roles: hit?.roles,
        };
      });

      return { data: annotated, paging: fbResponse?.paging };
    } catch (error) {
      handleFacebookApiError(error);
    }
  }
}

