import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { ChannelProviderEnum } from "src/domains/channels/application/shared/types/channel-provider.type";
import { AccountAdChannel } from "src/domains/channels/domain/entities/account-ad-channel.entity";
import { AdChannel } from "src/domains/channels/domain/entities/ad-channel.entity";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { FACEBOOK_AD_ACCOUNT_QUERY } from "src/shared/value-objects/cache.constants";
import { In, Repository } from "typeorm";
import { FacebookAdAccountWithStatus } from "../dto/facebook-ad-account-with-status.dto";

@Injectable()
export class DisconnectAdAccountsUseCase {
  constructor(
    private readonly cacheService: CacheService,
    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,
    @InjectRepository(AccountAdChannel)
    private readonly accountAdChannelRepo: Repository<AccountAdChannel>,
  ) {}

  /**
   * Ngắt kết nối (disconnect) danh sách ad-accounts.
   *
   * @param userId - ID người dùng
   * @param accountId - ID tài khoản nội bộ
   * @param accounts - Danh sách ad accounts cần ngắt kết nối
   */
  async execute(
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
      .set({ isActive: false, roles: [] })
      .where("userId = :userId", { userId })
      .andWhere("accountId = :accountId", { accountId })
      .andWhere("adChannelId IN (:...channelIds)", { channelIds })
      .execute();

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
}

