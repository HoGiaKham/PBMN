import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { FACEBOOK_AD_ACCOUNT_QUERY } from "src/shared/value-objects/cache.constants";
import { In, Repository } from "typeorm";
import { User } from "../users/entities/user.entity";
import { CreateOrUpdateAdChannelDto } from "./application/dto/create-or-update-ad-channel.dto";
import { UpdateAccountAdChannelRolesDto } from "./application/dto/update-account-ad-channel-roles.dto";
import { AccountAdChannel } from "./domain/entities/account-ad-channel.entity";
import { AdChannel } from "./domain/entities/ad-channel.entity";
import { ChannelWebhookStatusEnum } from "./types/channel-webhook-status.enum";
import { AccountAdChannelRole } from "./types/enums/account-ad-channel-role.enum";

@Injectable()
export class AdChannelsService {
  private readonly logger = new Logger(AdChannelsService.name);
  constructor(
    private readonly cacheService: CacheService,
    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,

    @InjectRepository(AccountAdChannel)
    private readonly accountAdChannelRepo: Repository<AccountAdChannel>,

    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async getAll(
    userId: string,
    accountId?: string,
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

  /**
   * Lấy tất cả ad channels không filter theo userId
   * Lấy tất cả ad channels trong DB
   */
  async getAllWithoutUserFilter(
    accountId?: string,
    isActive?: boolean,
  ): Promise<AdChannel[]> {
    const qb = this.adChannelRepo
      .createQueryBuilder("adChannel")
      .leftJoinAndSelect("adChannel.accountAdChannels", "acc");

    if (isActive !== undefined) {
      qb.andWhere("acc.isActive = :isActive", { isActive });
    }

    if (accountId !== undefined) {
      qb.andWhere("acc.accountId = :accountId", { accountId });
    }

    qb.orderBy("adChannel.createdAt", "DESC");

    return qb.getMany();
  }

  async getById(userId: string, channelId: string): Promise<AdChannel> {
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
    channelId: string,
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
    workflowId: string;
    isActive?: boolean;
  }): Promise<AdChannel[]> {
    const normalizedWorkflowId = workflowId.trim();

    const qb = this.adChannelRepo
      .createQueryBuilder("adChannel")
      .innerJoinAndSelect("adChannel.accountAdChannels", "acc")
      .innerJoin(
        "ad_channel_workflows",
        "acw",
        "acw.adChannelId = adChannel.id",
      )
      .andWhere("acw.workflowId = :workflowId", {
        workflowId: normalizedWorkflowId,
      });

    if (isActive !== undefined) {
      qb.andWhere("acc.isActive = :isActive", { isActive });
    }

    return qb.getMany();
  }

  async updateAccountAdChannelRoles(
    userId: string,
    dto: UpdateAccountAdChannelRolesDto,
  ): Promise<{ updated: number }> {
    const uniqueIds = Array.from(new Set(dto.accountAdChannelIds));

    const accountChannels = await this.accountAdChannelRepo.find({
      where: { id: In(uniqueIds), userId },
    });

    if (accountChannels.length !== uniqueIds.length) {
      const foundIds = new Set(accountChannels.map((item) => item.id));
      const missing = uniqueIds.filter((id) => !foundIds.has(id));
      throw new NotFoundException(
        `Không tìm thấy account_ad_channel với id: ${missing.join(", ")}`,
      );
    }

    const adChannelIds = Array.from(
      new Set(accountChannels.map((item) => item.adChannelId)),
    );

    let existingAssignments: AccountAdChannel[] = [];

    if (dto.assign) {
      existingAssignments = await this.accountAdChannelRepo
        .createQueryBuilder("acc")
        .leftJoinAndSelect("acc.adChannel", "adChannel")
        .leftJoinAndSelect("acc.user", "user")
        .where("acc.userId = :userId", { userId })
        .andWhere("acc.adChannelId IN (:...adChannelIds)", { adChannelIds })
        .andWhere("acc.roles::jsonb ? :role", {
          role: dto.role,
        })
        .getMany();
    }

    const updatedEntities: AccountAdChannel[] = [];

    for (const entity of accountChannels) {
      if (dto.assign) {
        const duplicated = existingAssignments.find(
          (item) =>
            item.id !== entity.id &&
            item.userId === entity.userId &&
            item.adChannelId === entity.adChannelId,
        );

        if (duplicated) {
          // Lấy thông tin adChannel và user từ duplicated entity
          const adChannelName =
            duplicated.adChannel?.adProviderName ||
            `adChannel ${duplicated.adChannelId}`;
          const userName =
            duplicated.user?.fullName ||
            duplicated.user?.username ||
            `user ${duplicated.userId}`;

          throw new BadRequestException(
            `Tài khoản quảng cáo "${adChannelName}" đã được người dùng "${userName}" kết nối trước đó với quyền ${dto.role}`,
          );
        }
      }

      // Đảm bảo roles luôn là array (không null/undefined)
      const currentRoles = Array.isArray(entity.roles) ? entity.roles : [];
      const roleSet = new Set<AccountAdChannelRole>(currentRoles);

      if (dto.assign) {
        roleSet.add(dto.role);
      } else {
        roleSet.delete(dto.role);
      }

      const nextRoles = Array.from(roleSet);
      const hasChanged =
        currentRoles.length !== nextRoles.length ||
        nextRoles.some((role) => !currentRoles.includes(role));

      if (!hasChanged) {
        continue;
      }

      // Đảm bảo luôn là array, không phải null/undefined
      entity.roles = nextRoles;

      if (dto.assign && entity.roles?.includes(dto.role)) {
        existingAssignments.push(entity);
      }

      updatedEntities.push(entity);
    }

    if (updatedEntities.length === 0) {
      return { updated: 0 };
    }

    await this.accountAdChannelRepo.save(updatedEntities);
    await this.cacheService.deleteKeysByTag(
      `${FACEBOOK_AD_ACCOUNT_QUERY}:${userId}`,
    );
    return { updated: updatedEntities.length };
  }
}
