import { HttpService } from "@nestjs/axios";
import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { AccountUser } from "src/domains/accounts/entities/account-user.entity";
import { AccountAdChannel } from "src/domains/channels/entities/account-ad-channel.entity";
import { AdChannel } from "src/domains/channels/entities/ad-channel.entity";
import { AccountAdChannelRole } from "src/domains/channels/types/account-ad-channel-role.enum";
import { AdChannelProviderEnum } from "src/domains/channels/types/ad-channel-provider.type";
import { AdChannelStatus } from "src/domains/channels/types/ad-channel-status.type";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import { ChannelWebhookStatusEnum } from "src/domains/channels/types/channel-webhook-status.enum";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { FacebookSyncProducer } from "src/interfaces/queue/producers/facebook-sync.producer";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import {
  FACEBOOK_AD_ACCOUNT_QUERY,
  TTL_DEFAULT,
  TTL_ONE_DAY,
} from "src/shared/value-objects/cache.constants";
import {
  FACEBOOK_AD_ACCOUNTS_ENDPOINT,
  FACEBOOK_AD_ACCOUNTS_FIELDS,
  FACEBOOK_DEFAULT_LIMIT,
} from "src/shared/value-objects/facebook.constants";
import { In, Repository } from "typeorm";
import { FacebookRequestDto } from "../facebook/dto";
import { FacebookAdAccount } from "../facebook/types/facebook-ad-account.type";
import { FacebookResponse } from "../facebook/types/facebook-response.type";
import { FacebookAdAccountWithStatus } from "./dto/facebook-ad-account-with-status.dto";

@Injectable()
export class FacebookAdAccountsService {
  private readonly logger = new Logger(FacebookAdAccountsService.name);

  constructor(
    private readonly producer: FacebookSyncProducer,
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,
    @InjectRepository(AccountAdChannel)
    private readonly accountAdChannelRepo: Repository<AccountAdChannel>,
    @InjectRepository(AccountUser)
    private readonly accountUserRepo: Repository<AccountUser>,
  ) { }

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
   * @param accessToken - Facebook access token có quyền đọc ad-accounts.
   */
  async getAdAccounts(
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
        is_active: number;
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
          isConnected: hit?.is_active ? true : false,
          initialConnected: hit?.is_active ? true : false,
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

  /**
   * Kết nối (connect) danh sách ad-accounts do user chọn từ Facebook
   * vào hệ thống nội bộ (DB).
   *
   * Quy trình:
   * 1. Validate input (nếu không có accounts → trả về lỗi).
   * 2. Xoá cache ad-accounts toàn hệ thống để đảm bảo đồng bộ dữ liệu.
   * 3. Lấy bản ghi AccountUser để dùng accessToken.
   * 4. Với mỗi ad-account trong danh sách:
   *    a) Tìm AdChannel theo adProviderId (ID từ Facebook) và provider = FACEBOOK_AD.
   *    b) Nếu chưa tồn tại → tạo mới channel (status = ACTIVE).
   *    c) Tìm AccountAdChannel mapping giữa user/account/channel.
   *       - Nếu tồn tại → update isActive = true và accessToken mới.
   *       - Nếu chưa tồn tại → insert mới mapping với accessToken & isActive = true.
   * 5. Trả về HttpResult thành công.
   *
   * @param userId - ID người dùng trong hệ thống nội bộ
   * @param accountId - ID tài khoản nội bộ
   * @param accounts - Danh sách ad accounts từ Facebook (FacebookAdAccount[])
   */
  async connectAdAccounts(
    userId: string,
    accountId: string,
    accounts: FacebookAdAccountWithStatus[],
  ): Promise<HttpResult> {
    await this.cacheService.deleteKeysByTag(FACEBOOK_AD_ACCOUNT_QUERY);

    if (!accounts?.length) {
      return { success: false, message: "No ad accounts provided" };
    }

    // Lấy thông tin accountUser để lấy token
    const accountUser = await this.accountUserRepo.findOne({
      where: { userId, accountId },
    });

    if (!accountUser?.accessToken) {
      return {
        success: false,
        message: "No account access token provided",
      };
    }

    // Xử lý song song từng account
    const results = await Promise.all(
      accounts.map(async (fbAccount) => {
        // 1. Tìm channel đã tồn tại theo providerId
        let channel = await this.adChannelRepo.findOne({
          where: {
            adProviderId: fbAccount.id,
            provider: ChannelProviderEnum.FACEBOOK_AD,
          },
        });

        // 2. Nếu chưa có thì tạo mới channel
        if (!channel) {
          const newEntity = this.adChannelRepo.create({
            adProviderId: fbAccount.id,
            adProviderName: fbAccount.name,
            provider: ChannelProviderEnum.FACEBOOK_AD,
            status:
              fbAccount.account_status === 1
                ? AdChannelStatus.ACTIVE
                : AdChannelStatus.INACTIVE,
          });
          channel = await this.adChannelRepo.save(newEntity);
        }

        // 3. Kiểm tra mapping accountAdChannel
        const existingAccountChannel = await this.accountAdChannelRepo.findOne({
          where: {
            userId,
            accountId,
            adChannelId: channel.id,
          },
        });

        if (existingAccountChannel) {
          existingAccountChannel.isActive = true;
          existingAccountChannel.accessToken = accountUser.accessToken;
          existingAccountChannel.ownerId = fbAccount.owner;
          existingAccountChannel.businessId = fbAccount.business?.id;
          existingAccountChannel.businessName = fbAccount.business?.name;
          existingAccountChannel.userTasks = fbAccount.user_tasks;
          await this.accountAdChannelRepo.save(existingAccountChannel);
        } else {
          await this.accountAdChannelRepo.insert({
            userId,
            accountId,
            adChannelId: channel.id,
            accessToken: accountUser.accessToken,
            isActive: true,
            ownerId: fbAccount.owner,
            businessId: fbAccount.business?.id,
            businessName: fbAccount.business?.name,
            userTasks: fbAccount.user_tasks,
          });
        }

        return channel.id;
      }),
    );

    await this.producer.enqueueConnectAdAccount({
      accessToken: accountUser.accessToken,
      userId,
      accountId,
      adChannels: accounts,
    });

    return {
      success: true,
      message: "Connected ad accounts successfully",
      data: {
        count: results.length,
        channelIds: results,
      },
    };
  }

  async disconnectAdAccounts(
    userId: string,
    accountId: string,
    accounts: FacebookAdAccountWithStatus[],
  ): Promise<HttpResult> {
    if (!accounts?.length) {
      return { success: false, message: "No ad accounts provided" };
    }

    await this.cacheService.deleteKeysByTag(FACEBOOK_AD_ACCOUNT_QUERY);

    // 1) Lấy danh sách channel theo adProviderId (id của Facebook Ad Account)
    const adProviderIds = accounts.map((a) => String(a.id));
    const channels = await this.adChannelRepo.find({
      select: ["id", "adProviderId"],
      where: {
        provider: ChannelProviderEnum.FACEBOOK_AD,
        adProviderId: In(adProviderIds),
      },
    });

    if (channels.length === 0) {
      return {
        success: true,
        message: "No matching channels to disconnect",
        data: { affected: 0 },
      };
    }

    const channelIds = channels.map((c) => c.id);

    // 2) Batch UPDATE: set isActive=false cho mapping của user/account với các channel trên
    const result = await this.accountAdChannelRepo
      .createQueryBuilder()
      .update(AccountAdChannel)
      .set({ isActive: false, roles: null })
      .where("userId = :userId", { userId })
      .andWhere("accountId = :accountId", { accountId })
      .andWhere("adChannelId IN (:...channelIds)", { channelIds })
      .execute();

    // (tuỳ chọn) nếu muốn clear token/owner/business khi disconnect:
    // .set({ isActive: false, accessToken: null, ownerId: null, businessId: null, businessName: null })

    return {
      success: true,
      message: "Disconnected ad accounts successfully",
      data: {
        requestedAdProviderIds: adProviderIds,
        channelIds,
        affected: result.affected ?? 0,
      },
    };
  }

  /**
   * Lấy accessToken của user + accountId từ bảng account_ad_channel.
   *
   * @param userId - ID người dùng
   * @param accountId - ID tài khoản nội bộ
   * @returns accessToken (string) hoặc undefined nếu không tìm thấy
   */
  async getAccessTokenById(
    userId: string,
    accountId: string,
    adChannelId?: string,
  ): Promise<string | undefined> {
    try {
      const cacheKey = `ad-account:access-token:${userId}:${accountId}:${adChannelId}`;

      // Kiểm tra cache
      const cached = await this.cacheService.get<string | undefined>(cacheKey);

      if (cached) return cached;

      const record = await this.accountAdChannelRepo.findOne({
        where: {
          userId,
          accountId,
          ...(adChannelId ? { adChannelId: adChannelId } : {}),
        },
        select: ["accessToken"],
      });

      await this.cacheService.set(cacheKey, record?.accessToken, {
        ttlSeconds: TTL_ONE_DAY,
        tags: [`ad-account:access-token:${userId}:${accountId}`],
      });

      return record?.accessToken;
    } catch (error) {
      this.logger.error(
        `Error fetching accessToken: ${error.message}`,
        error.stack,
      );
      return undefined;
    }
  }
}
