import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AccountUser } from "src/domains/accounts/domain/entities/account-user.entity";
import { AdChannelStatus } from "src/domains/channels/application/shared/types/ad-channel-status.type";
import { ChannelProviderEnum } from "src/domains/channels/application/shared/types/channel-provider.type";
import { AccountAdChannel } from "src/domains/channels/domain/entities/account-ad-channel.entity";
import { AdChannel } from "src/domains/channels/domain/entities/ad-channel.entity";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { FacebookSyncProducer } from "src/interfaces/queue/producers/facebook-sync.producer";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { FACEBOOK_AD_ACCOUNT_QUERY } from "src/shared/value-objects/cache.constants";
import { Repository } from "typeorm";
import { FacebookAdAccountWithStatus } from "../dto/facebook-ad-account-with-status.dto";

@Injectable()
export class ConnectAdAccountsUseCase {
  constructor(
    private readonly producer: FacebookSyncProducer,
    private readonly cacheService: CacheService,
    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,
    @InjectRepository(AccountAdChannel)
    private readonly accountAdChannelRepo: Repository<AccountAdChannel>,
    @InjectRepository(AccountUser)
    private readonly accountUserRepo: Repository<AccountUser>,
  ) {}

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
  async execute(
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
}
