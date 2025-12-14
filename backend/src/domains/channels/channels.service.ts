import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { ConversationTagsService } from "../conversation-tags/conversation-tags.service";
import { FindTemplatesByChannelIdsUseCase } from "../quick-reply-template/application/use-cases/templates/find-templates-by-channel-ids.usecase";
import { AllowedChannelDto } from "./application/dto/allowed-channel.dto";
import {
  ChannelSettingsDto,
  ChannelSettingsResponseDto,
} from "./application/dto/channel-settings-response.dto";
import { CreateOrUpdateChannelDto } from "./application/dto/create-or-update-channel.dto";
import { UpdateAccountChannelRolesDto } from "./application/dto/update-account-channel-roles.dto";
import { AccountChannel } from "./domain/entities/account-channel.entity";
import { Channel } from "./domain/entities/channel.entity";
import { ChannelProviderEnum } from "./types/channel-provider.type";
import { ChannelWebhookStatusEnum } from "./types/channel-webhook-status.enum";
import { AccountChannelRole } from "./types/enums/account-channel-role.enum";

@Injectable()
export class ChannelsService {
  constructor(
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
    private readonly tagsService: ConversationTagsService,
    private readonly findTemplatesByChannelIdsUseCase: FindTemplatesByChannelIdsUseCase,
  ) {}

  async getAll(
    userId: string,
    accountId?: string,
    isActive?: boolean,
  ): Promise<Channel[]> {
    const queryBuilder = this.channelRepo
      .createQueryBuilder("channel")
      .innerJoinAndSelect(
        "channel.accountChannels",
        "accountChannel",
        ` accountChannel.userId = :userId
          ${isActive !== undefined ? "AND accountChannel.isActive = :isActive" : ""}
          ${accountId !== undefined ? "AND accountChannel.accountId = :accountId" : ""}
        `,
        {
          userId,
          ...(isActive !== undefined ? { isActive } : {}),
          ...(accountId !== undefined ? { accountId } : {}),
        },
      )
      .orderBy("channel.createdAt", "DESC");
    return await queryBuilder.getMany();
  }

  async getById(userId: string, channelId: string): Promise<Channel> {
    const channel = await this.channelRepo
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
   * Lấy Channel dựa trên providerId + provider
   */
  async getByProviderId(
    providerId: string,
    provider: ChannelProviderEnum,
  ): Promise<Channel> {
    const channel = await this.channelRepo.findOne({
      where: { providerId, provider },
      relations: ["accountChannels"],
    });

    if (!channel) {
      throw new NotFoundException(
        `Không tìm thấy Channel với providerId=${providerId} và provider=${provider}`,
      );
    }

    return channel;
  }

  async getAllowedChannels(
    userId: string,
    accountId?: string,
    adChannelId?: string,
  ): Promise<AllowedChannelDto[]> {
    if (!accountId || !adChannelId) return [];

    const qb = this.accountChannelRepo
      .createQueryBuilder("ac")
      .innerJoinAndSelect("ac.channel", "ch")
      .where("ac.userId = :userId", { userId })
      .andWhere("ac.accountId = :accountId", { accountId })
      .andWhere("ac.isActive = :isActive", { isActive: true })
      .andWhere(
        `JSON_OVERLAPS(COALESCE(ac.tasks, JSON_ARRAY()), JSON_ARRAY('ADVERTISE','MANAGE'))`,
      );

    qb.select([
      "ch",
      "ac.id",
      "ac.accountId",
      "ac.isActive",
      "ac.tasks",
      "ac.businessId",
      "ac.businessName",
      "ac.accessToken",
      "ac.createdAt",
      "ac.updatedAt",
    ]);

    const links = await qb.getMany();

    return links.map((ac) => ({
      channel: ac.channel,
      accountChannel: {
        id: ac.id,
        accountId: ac.accountId,
        isActive: ac.isActive,
        tasks: ac.tasks,
        businessId: ac.businessId,
        businessName: ac.businessName,
        accessToken: ac.accessToken,
        createdAt: ac.createdAt,
        updatedAt: ac.updatedAt,
      },
    }));
  }

  async createOrUpdateMany(
    dtos: CreateOrUpdateChannelDto[],
  ): Promise<Channel[]> {
    const results: Channel[] = [];

    for (const dto of dtos) {
      let channel = await this.channelRepo.findOne({
        where: {
          providerId: dto.providerId,
          provider: dto.provider,
        },
      });

      if (channel) {
        channel = this.channelRepo.merge(channel, dto);
      } else {
        channel = this.channelRepo.create(dto);
      }

      const savedChannel = await this.channelRepo.save(channel);
      results.push(savedChannel);

      const existingAccountChannel = await this.accountChannelRepo.findOne({
        where: {
          accountId: dto.accountId,
          channelId: savedChannel.id,
          userId: dto.userId,
        },
      });

      if (existingAccountChannel) {
        await this.accountChannelRepo.update(
          { id: existingAccountChannel.id },
          {
            accessToken: dto.accessToken,
            expiresAt: dto.expiresAt,
          },
        );
      } else {
        await this.accountChannelRepo.insert({
          accountId: dto.accountId,
          channelId: savedChannel.id,
          userId: dto.userId,
          accessToken: dto.accessToken,
          expiresAt: dto.expiresAt,
        });
      }
    }

    return results;
  }

  async updateWebhookStatus(
    channelId: string,
    status: ChannelWebhookStatusEnum,
  ): Promise<Channel> {
    const channel = await this.channelRepo.findOne({
      where: { id: channelId },
    });

    if (!channel) {
      throw new NotFoundException(`Không tìm thấy channel với ID ${channelId}`);
    }

    channel.webhookStatus = status;

    return await this.channelRepo.save(channel);
  }

  async getAccessTokenForUserChannel(
    userId: string,
    channelId: string,
  ): Promise<string> {
    const record = await this.accountChannelRepo.findOne({
      where: {
        userId,
        channelId,
        isActive: true,
      },
    });

    if (!record || !record.accessToken) {
      throw new NotFoundException("Không tìm thấy accessToken hợp lệ cho user");
    }

    return record.accessToken;
  }

  /**
   * Lấy settings cho nhiều channels
   * Chỉ gồm: tags và quick reply templates
   * Response: Record<channelId, settings> để frontend access O(1)
   */
  async getChannelSettings(
    userId: string,
    channelIds: string[],
  ): Promise<ChannelSettingsResponseDto> {
    if (channelIds.length === 0) {
      return { settings: {} };
    }

    // Fetch tags, templates, và users đã kết nối channel song song
    const [tags, templates, connectedUsers] = await Promise.all([
      this.tagsService.getTagsByChannelIds(channelIds),
      this.findTemplatesByChannelIdsUseCase.execute(channelIds),
      // Lấy danh sách user đã kết nối tới các channel (từ account_channel)
      this.accountChannelRepo
        .createQueryBuilder("ac")
        .leftJoin("ac.user", "user")
        .select([
          "ac.channelId AS channelId",
          "user.id AS userId",
          "user.fullName AS fullName",
        ])
        .where("ac.channelId IN (:...channelIds)", { channelIds })
        .andWhere("ac.isActive = :isActive", { isActive: true })
        .getRawMany<{ channelid: string; userid: string; fullname: string }>(),
    ]);

    // Group tags theo channelId
    const tagsByChannelId = tags.reduce(
      (acc, tag) => {
        if (!acc[tag.channelId]) {
          acc[tag.channelId] = [];
        }
        acc[tag.channelId].push(tag);
        return acc;
      },
      {} as Record<string, typeof tags>,
    );

    // Group templates theo channelId
    const templatesByChannelId = templates.reduce(
      (acc, template) => {
        if (!acc[template.channelId]) {
          acc[template.channelId] = [];
        }
        acc[template.channelId].push(template);
        return acc;
      },
      {} as Record<string, typeof templates>,
    );

    // Group users theo channelId và deduplicate theo userId
    const usersByChannelId = connectedUsers.reduce(
      (acc, row) => {
        const { channelid, userid, fullname } = row;
        if (!acc[channelid]) {
          acc[channelid] = new Map<string, { id: string; fullName: string }>();
        }
        acc[channelid].set(userid, { id: userid, fullName: fullname });
        return acc;
      },
      {} as Record<string, Map<string, { id: string; fullName: string }>>,
    );

    // Tạo settings map cho từng channel
    const settingsMap: Record<string, ChannelSettingsDto> = {};

    channelIds.forEach((channelId) => {
      settingsMap[channelId] = {
        channelId,
        tags: tagsByChannelId[channelId] || [],
        quickTemplateMessages: templatesByChannelId[channelId] || [],
        users: Array.from(usersByChannelId[channelId]?.values() || []),
      };
    });

    return { settings: settingsMap };
  }

  async updateAccountChannelRoles(
    userId: string,
    dto: UpdateAccountChannelRolesDto,
  ): Promise<{ updated: number }> {
    const uniqueIds = Array.from(new Set(dto.accountChannelIds));

    const accountChannels = await this.accountChannelRepo.find({
      where: { id: In(uniqueIds), userId },
    });

    if (accountChannels.length !== uniqueIds.length) {
      const foundIds = new Set(accountChannels.map((item) => item.id));
      const missing = uniqueIds.filter((id) => !foundIds.has(id));
      throw new NotFoundException(
        `Không tìm thấy account_channel với id: ${missing.join(", ")}`,
      );
    }

    const channelIds = Array.from(
      new Set(accountChannels.map((item) => item.channelId)),
    );

    let existingAssignments: AccountChannel[] = [];

    if (dto.assign) {
      existingAssignments = await this.accountChannelRepo
        .createQueryBuilder("ac")
        .leftJoinAndSelect("ac.channel", "channel")
        .leftJoinAndSelect("ac.user", "user")
        .where("ac.userId = :userId", { userId })
        .andWhere("ac.channelId IN (:...channelIds)", { channelIds })
        .andWhere("ac.roles::jsonb ? :role", {
          role: dto.role,
        })
        .getMany();
    }

    const updatedEntities: AccountChannel[] = [];

    for (const entity of accountChannels) {
      if (dto.assign) {
        const duplicated = existingAssignments.find(
          (item) =>
            item.id !== entity.id &&
            item.userId === entity.userId &&
            item.channelId === entity.channelId,
        );

        if (duplicated) {
          // Lấy thông tin channel và user từ duplicated entity
          const channelName =
            duplicated.channel?.providerName ||
            `channel ${duplicated.channelId}`;
          const userName =
            duplicated.user?.fullName ||
            duplicated.user?.username ||
            `user ${duplicated.userId}`;

          throw new BadRequestException(
            `Trang "${channelName}" đã được người dùng "${userName}" kết nối trước đó với quyền ${dto.role}`,
          );
        }
      }

      // Đảm bảo roles luôn là array (không null/undefined)
      const currentRoles = Array.isArray(entity.roles) ? entity.roles : [];
      const roleSet = new Set<AccountChannelRole>(currentRoles);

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

    await this.accountChannelRepo.save(updatedEntities);
    return { updated: updatedEntities.length };
  }
}
