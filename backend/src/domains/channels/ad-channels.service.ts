import { BadRequestException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { AccountAdChannel } from "./entities/account-ad-channel.entity";
import { AdChannel } from "./entities/ad-channel.entity";
import { CreateOrUpdateAdChannelDto } from "./dto/create-or-update-ad-channel.dto";
import { ChannelWebhookStatusEnum } from "./types/channel-webhook-status.enum";
import { User } from "../users/entities/user.entity";
import {
  UserWithAdChannelsDto,
  AdChannelWithUsersDto,
} from "./dto/user-with-ad-channels.dto";
import { UpdateAccountAdChannelRolesDto } from "./dto/update-account-ad-channel-roles.dto";
import { AccountAdChannelRole } from "./types/enums/account-ad-channel-role.enum";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { FACEBOOK_AD_ACCOUNT_QUERY } from "src/shared/value-objects/cache.constants";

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

  /**
   * Lấy tất cả ad channels không filter theo userId
   * Lấy tất cả ad channels trong DB
   */
  async getAllWithoutUserFilter(
    accountId?: number,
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

  /**
   * Lấy danh sách users có kết nối với adChannel thông qua accountAdChannels
   * Trả về user với mảng id adchannels của họ
   */
  async getUsersWithAdChannels(
    accountId?: number,
    isActive?: boolean,
  ): Promise<UserWithAdChannelsDto[]> {
    // Query để lấy tất cả accountAdChannels với relations
    const qb = this.accountAdChannelRepo
      .createQueryBuilder("acc")
      .innerJoinAndSelect("acc.user", "user")
      .innerJoinAndSelect("acc.adChannel", "adChannel")
      .select(["acc.userId", "user.id", "user.fullName", "adChannel.id"]);

    if (accountId !== undefined) {
      qb.andWhere("acc.accountId = :accountId", { accountId });
    }

    if (isActive !== undefined) {
      qb.andWhere("acc.isActive = :isActive", { isActive });
    }

    const accountAdChannels = await qb.getMany();

    // Nhóm theo userId và tạo response
    const userMap = new Map<number, UserWithAdChannelsDto>();

    for (const acc of accountAdChannels) {
      const userId = acc.userId;

      if (!userMap.has(userId)) {
        userMap.set(userId, {
          id: acc.user.id,
          fullName: acc.user.fullName || "",
          adChannelIds: [],
        });
      }

      const userData = userMap.get(userId)!;
      const adChannelId = acc.adChannel.id;

      // Kiểm tra xem adChannelId đã có trong mảng chưa (tránh duplicate)
      if (!userData.adChannelIds.includes(adChannelId)) {
        userData.adChannelIds.push(adChannelId);
      }
    }

    return Array.from(userMap.values());
  }

  /**
   * Lấy danh sách adChannels có user kết nối đến
   */
  async getAdChannelsWithUsers(
    accountId?: number,
    isActive?: boolean,
  ): Promise<AdChannelWithUsersDto[]> {
    const qb = this.adChannelRepo
      .createQueryBuilder("adChannel")
      .innerJoin("adChannel.accountAdChannels", "acc")
      .select("adChannel.id", "id")
      .addSelect("adChannel.adProviderId", "adProviderId")
      .addSelect("adChannel.adProviderName", "adProviderName");

    if (accountId !== undefined) {
      qb.andWhere("acc.accountId = :accountId", { accountId });
    }

    if (isActive !== undefined) {
      qb.andWhere("acc.isActive = :isActive", { isActive });
    }

    qb.groupBy("adChannel.id")
      .addGroupBy("adChannel.adProviderId")
      .addGroupBy("adChannel.adProviderName");

    const results = await qb.getRawMany();
    return results.map((r) => ({
      id: r.id,
      adProviderId: r.adProviderId,
      adProviderName: r.adProviderName,
    }));
  }

  async updateAccountAdChannelRoles(
    userId: number,
    dto: UpdateAccountAdChannelRolesDto,
  ): Promise<{ updated: number }>
  {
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
        .where("acc.userId = :userId", { userId })
        .andWhere("acc.adChannelId IN (:...adChannelIds)", { adChannelIds })
        .andWhere("FIND_IN_SET(:role, COALESCE(acc.roles, '')) > 0", {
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
          throw new BadRequestException(
            `User ${entity.userId} đã được gán quyền ${dto.role} với adChannel ${entity.adChannelId}`,
          );
        }
      }

      const roleSet = new Set<AccountAdChannelRole>(entity.roles || []);

      if (dto.assign) {
        roleSet.add(dto.role);
      } else {
        roleSet.delete(dto.role);
      }

      const nextRoles = Array.from(roleSet);
      const hasChanged =
        (entity.roles || []).length !== nextRoles.length ||
        nextRoles.some((role) => !(entity.roles || []).includes(role));

      if (!hasChanged) {
        continue;
      }

      entity.roles = nextRoles.length > 0 ? nextRoles : null;

      if (dto.assign && entity.roles?.includes(dto.role)) {
        existingAssignments.push(entity);
      }

      updatedEntities.push(entity);
    }

    if (updatedEntities.length === 0) {
      return { updated: 0 };
    }

    await this.accountAdChannelRepo.save(updatedEntities);
    await this.cacheService.deleteKeysByTag(`${FACEBOOK_AD_ACCOUNT_QUERY}:${userId}`);
    return { updated: updatedEntities.length };
  }
}
