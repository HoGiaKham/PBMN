import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AccountAdChannel } from "./entities/account-ad-channel.entity";
import { AdChannel } from "./entities/ad-channel.entity";
import { CreateOrUpdateAdChannelDto } from "./dto/create-or-update-ad-channel.dto";
import { ChannelWebhookStatusEnum } from "./types/channel-webhook-status.enum";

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

  async createOrUpdateMany(
    dtos: CreateOrUpdateAdChannelDto[],
  ): Promise<AdChannel[]> {
    const results: AdChannel[] = [];

    for (const dto of dtos) {
      // 1. Tìm channel theo providerId + provider
      let channel = await this.adChannelRepo.findOne({
        where: {
          adProviderId: dto.adProviderId,
          provider: dto.provider,
        },
      });

      // 2. Tạo hoặc cập nhật channel
      if (channel) {
        channel = this.adChannelRepo.merge(channel, dto); // chỉ merge các field hợp lệ trong Channel
      } else {
        channel = this.adChannelRepo.create(dto); // dto phải chỉ chứa field thuộc về Channel
      }

      const savedChannel = await this.adChannelRepo.save(channel);
      results.push(savedChannel);

      // 3. Kiểm tra tồn tại của bản ghi account_channel
      const existingAccountChannel = await this.accountAdChannelRepo.findOne({
        where: {
          accountId: dto.accountId,
          adChannelId: savedChannel.id,
          userId: dto.userId,
        },
      });

      if (existingAccountChannel) {
        // Đã tồn tại → cập nhật accessToken nếu cần
        await this.accountAdChannelRepo.update(
          { id: existingAccountChannel.id },
          { accessToken: dto.accessToken },
        );
      } else {
        // Chưa tồn tại → insert mới
        await this.accountAdChannelRepo.insert({
          accountId: dto.accountId,
          adChannelId: savedChannel.id,
          userId: dto.userId,
          accessToken: dto.accessToken,
        });
      }
    }
    return results;
  }

  async updateWebhookStatus(
    channelId: number,
    status: ChannelWebhookStatusEnum,
  ): Promise<AdChannel> {
    const channel = await this.adChannelRepo.findOne({
      where: { id: channelId },
    });

    if (!channel) {
      throw new NotFoundException(`Không tìm thấy channel với ID ${channelId}`);
    }

    channel.webhookStatus = status;

    return await this.adChannelRepo.save(channel);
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
