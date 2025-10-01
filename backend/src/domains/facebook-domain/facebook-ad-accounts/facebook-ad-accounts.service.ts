import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AxiosError } from "axios";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { AccountUser } from "src/domains/accounts/entities/account-user.entity";
import { AccountAdChannel } from "src/domains/channels/entities/account-ad-channel.entity";
import { AdChannel } from "src/domains/channels/entities/ad-channel.entity";
import { AdChannelStatus } from "src/domains/channels/types/ad-channel-status.type";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { FacebookSyncProducer } from "src/interfaces/queue/producers/facebook-sync.producer";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import {
  TTL_DEFAULT,
  TTL_ONE_DAY,
} from "src/shared/value-objects/cache.constants";
import {
  FACEBOOK_AD_ACCOUNTS_ENDPOINT,
  FACEBOOK_AD_ACCOUNTS_FIELDS,
  FACEBOOK_DEFAULT_LIMIT,
} from "src/shared/value-objects/facebook.constants";
import { In, Repository } from "typeorm";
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
   * @param accessToken - Facebook access token có quyền đọc ad-accounts.
   */
  async getAdAccounts(
    accessToken: string,
  ): Promise<FacebookResponse<FacebookAdAccount>> {
    if (!accessToken) {
      throw new BadRequestException("accessToken is required");
    }

    // Hash token để tạo cache key an toàn
    const cacheKey = buildCacheKey("facebook:adaccounts", { accessToken });

    // Kiểm tra cache
    const cached =
      await this.cacheService.get<FacebookResponse<FacebookAdAccount>>(
        cacheKey,
      );
    if (cached) return cached;

    try {
      // Gọi API Facebook
      const { data } = await this.http.axiosRef.get<
        FacebookResponse<FacebookAdAccount>
      >(FACEBOOK_AD_ACCOUNTS_ENDPOINT, {
        params: {
          access_token: accessToken,
          fields: FACEBOOK_AD_ACCOUNTS_FIELDS,
          limit: FACEBOOK_DEFAULT_LIMIT,
        },
        headers: { "Cache-Control": "no-store" },
      });

      await this.cacheService.set(cacheKey, data, {
        ttlSeconds: TTL_DEFAULT,
        tags: [`facebook:adaccounts`],
      });

      return data;
    } catch (error) {
      // Xử lý lỗi từ API Facebook
      handleFacebookApiError(error as AxiosError);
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
    userId: number,
    accountId: number,
    accounts: FacebookAdAccountWithStatus[],
  ): Promise<HttpResult> {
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
      accountId: accountId,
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
    userId: number,
    accountId: number,
    accounts: FacebookAdAccountWithStatus[],
  ): Promise<HttpResult> {
    if (!accounts?.length) {
      return { success: false, message: "No ad accounts provided" };
    }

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
      .set({ isActive: false })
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
    userId: number,
    accountId: number,
    adChannelId?: number,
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
