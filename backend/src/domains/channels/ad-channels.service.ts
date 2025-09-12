import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AccountAdChannel } from "./entities/account-ad-channel.entity";
import { AdChannel } from "./entities/ad-channel.entity";

@Injectable()
export class AdChannelsService {
  private readonly logger = new Logger(AdChannelsService.name);
  constructor(
    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,

    @InjectRepository(AccountAdChannel)
    private readonly accountAdChannelRepo: Repository<AccountAdChannel>,
  ) {}

  async getAll(
    userId: number,
    accountId?: number,
    isActive?: boolean,
  ): Promise<AdChannel[]> {
    const qb = this.adChannelRepo
      .createQueryBuilder("adChannel")
      .innerJoinAndSelect(
        "adChannel.accountAdChannels",
        "acc",
        ` acc.userId = :userId 
          ${isActive !== undefined ? "AND acc.isActive = :isActive" : ""}
          ${accountId !== undefined ? "AND acc.accountId = :accountId" : ""}
        `,
        {
          userId,
          ...(isActive !== undefined ? { isActive } : {}),
          ...(accountId !== undefined ? { accountId } : {}),
        },
      )
      .leftJoin("ad_channel_workflows", "acw", "acw.adChannelId = adChannel.id")
      .leftJoin("workflows", "wf", "wf.id = acw.workflowId")
      .addSelect(["wf.id", "wf.name"])
      .orderBy("adChannel.createdAt", "DESC");

    return qb.getMany();
  }

  async getById(userId: number, channelId: number): Promise<AdChannel> {
    const channel = await this.adChannelRepo
      .createQueryBuilder("channel")
      .leftJoinAndSelect("channel.accountChannels", "accountChannel")
      .where("channel.id = :channelId", { channelId })
      .andWhere("accountChannel.userId = :userId", { userId })
      .getOne();

    if (!channel) {
      throw new NotFoundException(
        "Channel không tồn tại hoặc không thuộc về người dùng",
      );
    }

    return channel;
  }

  /**
   * Lấy accessToken của user + accountId từ bảng account_ad_channel.
   *
   * @param userId - ID người dùng
   * @param accountId - ID tài khoản nội bộ
   * @returns accessToken (string) hoặc undefined nếu không tìm thấy
   */
  async getAccessTokenForUserAdChannel(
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

  async getAllForAutomation({
    workflowId,
    isActive,
  }: {
    workflowId: number;
    isActive?: boolean;
  }): Promise<AdChannel[]> {
    const qb = this.adChannelRepo
      .createQueryBuilder("adChannel")
      .innerJoinAndSelect("adChannel.accountAdChannels", "acc")
      .innerJoin(
        "ad_channel_workflows",
        "acw",
        "acw.adChannelId = adChannel.id",
      )
      .andWhere("acw.workflowId = :workflowId", { workflowId });

    if (isActive !== undefined) {
      qb.andWhere("acc.isActive = :isActive", { isActive });
    }

    return qb.getMany();
  }
}
