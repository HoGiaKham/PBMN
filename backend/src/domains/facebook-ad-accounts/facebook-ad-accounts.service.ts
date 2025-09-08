import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AxiosError } from "axios";
import { Job } from "bullmq";
import { createHash } from "crypto";
import {
  FACEBOOK_AD_ACCOUNTS_ENDPOINT,
  FACEBOOK_AD_ACCOUNTS_FIELDS,
  FACEBOOK_DEFAULT_LIMIT,
} from "src/shared/value-objects/facebook.constants";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { FacebookSyncProducer } from "src/interfaces/queue/producers/facebook-sync.producer";
import { In, Repository } from "typeorm";
import { AccountUser } from "../accounts/entities/account-user.entity";
import { AccountAdChannel } from "../channels/entities/account-ad-channel.entity";
import { AdChannel } from "../channels/entities/ad-channel.entity";
import { ChannelProviderEnum } from "../channels/types/channel-provider.type";
import { FacebookResponse } from "../facebook/types/facebook-response.type";
import { FacebookAdAccount } from "../facebook/types/facebook-ad-account.type";
import { FacebookAdAccountWithStatus } from "./dto/facebook-ad-account-with-status.dto";
import { TTL_DEFAULT } from "src/shared/value-objects/cache.constants";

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
    const tokenHash = createHash("md5").update(accessToken).digest("hex");
    const cacheKey = `facebook:adaccounts:${tokenHash}`;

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

      // Lưu cache với TTL = 600 giây và gắn tags
      await this.cacheService.set(cacheKey, data, {
        ttlSeconds: TTL_DEFAULT,
        tags: [`facebook:adaccounts`, `facebook:adaccounts:${tokenHash}`],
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

    // Xoá cache ad-accounts toàn hệ thống
    await this.cacheService.deleteKeysByTag(`facebook:adaccounts`);

    // Lấy thông tin accountUser để lấy token
    const accountUser = await this.accountUserRepo.findOne({
      where: { userId, accountId },
    });

    if (!accountUser?.accessToken) {
      return {
        success: false,
        message: "No ad accounts access token provided",
      };
    }

    const jobs: Job<any, any, string>[] = [];
    for (const account of accounts) {
      const job = await this.producer.enqueueConnectAdAccount({
        userId,
        accountId,
        accessToken: accountUser.accessToken,
        facebookAdAccount: account,
      });
      jobs.push(job);
    }

    return {
      success: true,
      message: "Enqueued ad-account connections",
      data: {
        count: jobs.length,
        jobs: jobs.map((job) => ({ ...job.data, id: job.id })),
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
      const record = await this.accountAdChannelRepo.findOne({
        where: {
          userId,
          accountId,
          ...(adChannelId ? { adChannelId: adChannelId } : {}),
        },
        select: ["accessToken"],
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
