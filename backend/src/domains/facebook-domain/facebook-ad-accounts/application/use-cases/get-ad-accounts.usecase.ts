import { HttpService } from "@nestjs/axios";
import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { AccountAdChannelRole } from "src/domains/channels/application/shared/types/account-ad-channel-role.enum";
import { AdChannelProviderEnum } from "src/domains/channels/application/shared/types/ad-channel-provider.type";
import { ChannelWebhookStatusEnum } from "src/domains/channels/application/shared/types/channel-webhook-status.enum";
import { AccountAdChannel } from "src/domains/channels/domain/entities/account-ad-channel.entity";
import { AdChannel } from "src/domains/channels/domain/entities/ad-channel.entity";
import { CacheService } from "src/infrastructure/cache/cache.service";
import {
  FACEBOOK_AD_ACCOUNT_QUERY,
  TTL_DEFAULT,
} from "src/shared/value-objects/cache.constants";
import {
  FACEBOOK_AD_ACCOUNTS_ENDPOINT,
  FACEBOOK_AD_ACCOUNTS_FIELDS,
  FACEBOOK_DEFAULT_LIMIT,
} from "src/shared/value-objects/facebook.constants";
import { Repository } from "typeorm";
import { FacebookRequestDto } from "../../../facebook/dto";
import { FacebookAdAccount } from "../../../facebook/types/facebook-ad-account.type";
import { FacebookResponse } from "../../../facebook/types/facebook-response.type";
import { FacebookAdAccountWithStatus } from "../dto/facebook-ad-account-with-status.dto";

@Injectable()
export class GetAdAccountsUseCase {
  constructor(
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    @InjectRepository(AccountAdChannel)
    private readonly accountAdChannelRepo: Repository<AccountAdChannel>,
  ) {}

  /**
   * Lấy danh sách tài khoản quảng cáo (ad-accounts) từ Facebook Graph API.
   *
   * Quy trình:
   * 1. Kiểm tra accessToken hợp lệ (nếu không có → throw 400).
   * 2. Tạo cache key từ accessToken (hash MD5 để tránh lộ token).
   * 3. Nếu đã có cache → trả về luôn dữ liệu từ cache.
   * 4. Nếu chưa có:
   *    - Gọi Graph API: /me/adaccounts với fields & limit cố định.
   *    - Lưu kết quả vào cache (TTL = 600s, gắn tags để xoá theo nhóm).
   * 5. Trả về dữ liệu dạng FacebookResponse<FacebookAdAccount>.
   *
   * @param userId - ID người dùng
   * @param dto - DTO chứa accessToken và các tham số query
   * @returns Danh sách ad accounts với trạng thái kết nối
   */
  async execute(
    userId: string,
    dto: FacebookRequestDto,
  ): Promise<FacebookResponse<FacebookAdAccountWithStatus>> {
    if (!dto.accessToken) throw new NotFoundException("Missing");

    const cacheKey = buildCacheKey(`${FACEBOOK_AD_ACCOUNT_QUERY}:${userId}`, {
      accessToken: dto.accessToken,
      after: dto.after,
    });

    const cached =
      await this.cacheService.get<
        FacebookResponse<FacebookAdAccountWithStatus>
      >(cacheKey);
    if (cached) return cached;

    const params: Record<string, string | number | string[] | undefined> = {
      access_token: dto.accessToken,
      fields: dto.fields ?? FACEBOOK_AD_ACCOUNTS_FIELDS,
      limit: dto.limit ?? FACEBOOK_DEFAULT_LIMIT,
    };

    if (dto.after) params.after = dto.after;
    if (dto.before) params.before = dto.before;

    try {
      const { data } = await this.http.axiosRef.get<
        FacebookResponse<FacebookAdAccount>
      >(FACEBOOK_AD_ACCOUNTS_ENDPOINT, {
        params,
        headers: { "Cache-Control": "no-store" },
      });

      const accounts = data?.data ?? [];
      if (accounts.length === 0) {
        return { data: [], paging: data?.paging };
      }

      const accountIds = accounts.map((p) => p.id);

      // Query DB để xem account nào đã connect
      const qb = this.accountAdChannelRepo
        .createQueryBuilder("aac")
        .innerJoin(AdChannel, "ch", "ch.id = aac.adChannelId")
        .where("aac.accountId = :accountId", {
          accountId: dto.internalAccountId,
        })
        .andWhere("ch.provider = :provider", {
          provider: AdChannelProviderEnum.FACEBOOK_AD,
        })
        .andWhere("aac.userId = :userId", { userId })
        .andWhere("ch.adProviderId IN (:...accountIds)", { accountIds })
        .select([
          "aac.isActive AS is_active",
          "aac.roles AS roles",
          "aac.id AS account_ad_channel_id",
          "ch.id AS id",
          "ch.webhookStatus AS webhook_status",
          "ch.adProviderId AS ad_provider_id",
        ]);

      const rows = await qb.getRawMany<{
        webhook_status: ChannelWebhookStatusEnum;
        is_active: boolean;
        account_ad_channel_id: string | null;
        ad_provider_id: string;
        roles: AccountAdChannelRole[] | null;
      }>();

      const byProviderId = new Map(rows.map((r) => [r.ad_provider_id, r]));

      // Annotate accounts
      const annotated: FacebookAdAccountWithStatus[] = accounts.map((acc) => {
        const hit = byProviderId.get(acc.id);

        return {
          ...acc,
          isConnected: hit?.is_active,
          initialConnected: hit?.is_active,
          adChannel: {
            accountAdChannelId: hit?.account_ad_channel_id,
            isActive: hit?.is_active,
            roles: hit?.roles,
            webhookStatus: hit?.webhook_status,
            adProviderId: hit?.ad_provider_id,
          },
        };
      });

      const result = { data: annotated, paging: data?.paging };

      await this.cacheService.set(cacheKey, result, {
        ttlSeconds: TTL_DEFAULT,
        tags: [
          `${FACEBOOK_AD_ACCOUNT_QUERY}`,
          `${FACEBOOK_AD_ACCOUNT_QUERY}:${userId}`,
        ],
      });

      return result;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }
}

