import { HttpService } from '@nestjs/axios';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AxiosError } from 'axios';
import { createHash } from 'crypto';
import { FACEBOOK_AD_ACCOUNTS_ENDPOINT, FACEBOOK_AD_ACCOUNTS_FIELDS, FACEBOOK_DEFAULT_LIMIT } from 'src/common/constants/facebook.constants';
import { HttpResult } from 'src/common/dto/http-result.dto';
import { handleFacebookApiError } from 'src/common/helper/handle-facebook-api-error';
import { CacheService } from 'src/infrastructure/cache/cache.service';
import { Repository } from 'typeorm';
import { AccountUser } from '../accounts/entities/account-user.entity';
import { AccountAdChannel } from '../channels/entities/account-ad-channel.entity';
import { AdChannel } from '../channels/entities/ad-channel.entity';
import { AdChannelStatus } from '../channels/types/ad-channel-status.type';
import { ChannelProviderEnum } from '../channels/types/channel-provider.type';
import { FacebookResponse } from '../facebook/types/facebook-response.type';
import { FacebookAdAccount } from './types/facebook-ad-account.type';

@Injectable()
export class FacebookAdAccountsService {
  private readonly logger = new Logger(FacebookAdAccountsService.name)

  constructor(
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
  async getAdAccounts(accessToken: string): Promise<FacebookResponse<FacebookAdAccount>> {
    if (!accessToken) {
      throw new BadRequestException('accessToken is required');
    }

    // Hash token để tạo cache key an toàn
    const tokenHash = createHash('md5').update(accessToken).digest('hex');
    const cacheKey = `facebook:adaccounts:${tokenHash}`;

    // Kiểm tra cache
    const cached = await this.cacheService.get<FacebookResponse<FacebookAdAccount>>(cacheKey);
    if (cached) return cached;

    try {
      // Gọi API Facebook
      const { data } = await this.http.axiosRef.get<FacebookResponse<FacebookAdAccount>>(
        FACEBOOK_AD_ACCOUNTS_ENDPOINT,
        {
          params: {
            access_token: accessToken,
            fields: FACEBOOK_AD_ACCOUNTS_FIELDS,
            limit: FACEBOOK_DEFAULT_LIMIT,
          },
          headers: { 'Cache-Control': 'no-store' },
        },
      );

      // Lưu cache với TTL = 600 giây và gắn tags
      await this.cacheService.set(cacheKey, data, {
        ttlSeconds: 600,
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
  async connectAdAccounts(userId: number, accountId: number, accounts: FacebookAdAccount[]): Promise<HttpResult> {
    if (!accounts?.length) {
      return { success: false, message: 'No ad accounts provided' };
    }

    // Xoá cache ad-accounts toàn hệ thống
    await this.cacheService.deleteKeysByTag(`facebook:adaccounts`);

    // Lấy thông tin accountUser để lấy token
    const accountUser = await this.accountUserRepo.findOne({
      where: { userId, accountId },
    });

    for (const dto of accounts) {
      // 1. Tìm channel đã tồn tại theo providerId
      let channel = await this.adChannelRepo.findOne({
        where: {
          adProviderId: dto.id,
          provider: ChannelProviderEnum.FACEBOOK_AD
        },
      });

      // 2. Nếu chưa có thì tạo mới channel
      if (!channel) {
        const newEntity = this.adChannelRepo.create({
          accountId: accountId,
          provider: ChannelProviderEnum.FACEBOOK_AD,
          adProviderId: dto.id,
          adProviderName: dto.name,
          status: AdChannelStatus.ACTIVE,
        });
        channel = await this.adChannelRepo.save(newEntity);
      }

      // 3. Kiểm tra mapping accountAdChannel
      const existingAccountChannel = await this.accountAdChannelRepo.findOne({
        where: {
          userId,
          accountId: accountId,
          adChannelId: channel.id,
        },
      });

      if (existingAccountChannel) {
        // 4. Nếu tồn tại → cập nhật isActive và token
        existingAccountChannel.isActive = true;
        existingAccountChannel.accessToken = accountUser?.accessToken;
        await this.accountAdChannelRepo.save(existingAccountChannel);
      } else {
        // 5. Nếu chưa có → tạo mới mapping
        await this.accountAdChannelRepo.insert({
          userId,
          accountId,
          adChannelId: channel.id,
          accessToken: accountUser?.accessToken,
          isActive: true,
        });
      }
    }
    return { success: true, message: 'Ad accounts connected successfully' };
  }

  /**
   * Lấy accessToken của user + accountId từ bảng account_ad_channel.
   * 
   * @param userId - ID người dùng
   * @param accountId - ID tài khoản nội bộ
   * @returns accessToken (string) hoặc undefined nếu không tìm thấy
   */
  async getAccessTokenById(userId: number, accountId: number): Promise<string | undefined> {
    try {
      const record = await this.accountAdChannelRepo.findOne({
        where: {
          userId,
          accountId,
        },
        select: ['accessToken'], // Chỉ lấy cột accessToken để tối ưu
      });

      return record?.accessToken;
    } catch (error) {
      this.logger.error(`Error fetching accessToken: ${error.message}`, error.stack);
      return undefined;
    }
  }
}
