import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AllowedChannelDto } from "./dto/allowed-channel.dto";
import { CreateOrUpdateChannelDto } from "./dto/create-or-update-channel.dto";
import { ChannelSettingsResponseDto, ChannelSettingsDto } from "./dto/channel-settings-response.dto";
import { AccountChannel } from "./entities/account-channel.entity";
import { Channel } from "./entities/channel.entity";
import { ChannelProviderEnum } from "./types/channel-provider.type";
import { ChannelWebhookStatusEnum } from "./types/channel-webhook-status.enum";
import { ConversationTagsService } from "../conversation-tags/conversation-tags.service";
import { QuickReplyTemplateService } from "../quick-reply-template/quick-reply-template.service";
import { CacheService } from "src/infrastructure/cache/cache.service";

@Injectable()
export class ChannelsService {
  constructor(
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,

    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,

    private readonly tagsService: ConversationTagsService,
    private readonly templatesService: QuickReplyTemplateService,
    private readonly cacheService: CacheService,
  ) {}

  async getAll(
    userId: number,
    accountId?: number,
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

  async getById(userId: number, channelId: number): Promise<Channel> {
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
    userId: number,
    accountId?: number,
    adChannelId?: number,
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
    channelId: number,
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
    userId: number,
    channelId: number,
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
   * Lấy settings cho nhiều channels với cache
   * Chỉ gồm: tags và quick reply templates
   * Response: Record<channelId, settings> để frontend access O(1)
   * 
   * Cache strategy:
   * - TTL: 5 phút
   * - Cache key: channel_settings:{channelId}
   * - Invalidate khi có CRUD tags/templates
   */
  async getChannelSettings(
    userId: number,
    channelIds: number[],
  ): Promise<ChannelSettingsResponseDto> {
    if (channelIds.length === 0) {
      return { settings: {} };
    }

    // Lấy settings từ cache hoặc DB
    const settingsMap: Record<number, ChannelSettingsDto> = {};
    const channelIdsToFetch: number[] = [];

    // 1. Thử lấy từ cache trước
    await Promise.all(
      channelIds.map(async (channelId) => {
        const cacheKey = `channel_settings:${channelId}`;
        const cached = await this.cacheService.get<ChannelSettingsDto>(cacheKey);
        
        if (cached) {
          settingsMap[channelId] = cached;
        } else {
          channelIdsToFetch.push(channelId);
        }
      })
    );

    // 2. Nếu có channels chưa có trong cache, fetch từ DB
    if (channelIdsToFetch.length > 0) {
      // Query 1: Lấy tất cả tags của các channels (1 query với IN)
      const tags = await this.tagsService.getTagsByChannelIds(channelIdsToFetch);

      // Query 2: Lấy tất cả quick reply templates của các channels (1 query với IN)
      const templates = await this.templatesService.findByChannelIds(channelIdsToFetch);

      // 3. Group tags theo channelId
      const tagsByChannelId = tags.reduce((acc, tag) => {
        if (!acc[tag.channelId]) {
          acc[tag.channelId] = [];
        }
        acc[tag.channelId].push(tag);
        return acc;
      }, {} as Record<number, typeof tags>);

      // 4. Group templates theo channelId
      const templatesByChannelId = templates.reduce((acc, template) => {
        if (!acc[template.channelId]) {
          acc[template.channelId] = [];
        }
        acc[template.channelId].push(template);
        return acc;
      }, {} as Record<number, typeof templates>);

      // 5. Tạo settings cho từng channel và cache
      await Promise.all(
        channelIdsToFetch.map(async (channelId) => {
          const channelSettings: ChannelSettingsDto = {
            channelId,
            tags: tagsByChannelId[channelId] || [],
            quickTemplateMessages: templatesByChannelId[channelId] || [],
          };

          settingsMap[channelId] = channelSettings;

          // Cache với TTL 5 phút và tag để có thể invalidate
          const cacheKey = `channel_settings:${channelId}`;
          await this.cacheService.set(cacheKey, channelSettings, {
            ttlSeconds: 300, // 5 phút
            tags: [`channel:${channelId}:settings`],
          });
        })
      );
    }

    return { settings: settingsMap };
  }

  /**
   * Invalidate cache settings của một channel
   * Gọi khi có CRUD tags hoặc templates
   */
  async invalidateChannelSettings(channelId: number): Promise<void> {
    await this.cacheService.deleteKeysByTag(`channel:${channelId}:settings`);
  }
}
