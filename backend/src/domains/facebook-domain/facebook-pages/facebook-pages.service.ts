import { HttpService } from "@nestjs/axios";
import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { AccountChannel } from "src/domains/channels/entities/account-channel.entity";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import { NotificationStatus } from "src/domains/notifications/enums/notification-status.enum";
import { NotificationType } from "src/domains/notifications/enums/notification-type.enum";
import { NotificationService } from "src/domains/notifications/notifications.service";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import {
  FACEBOOK_PAGES_QUERY,
  TTL_DEFAULT,
} from "src/shared/value-objects/cache.constants";
import {
  FACEBOOK_CONVERSATION_FIELDS,
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
  FACEBOOK_PAGES_ENDPOINT,
  FACEBOOK_PAGES_FIELDS,
} from "src/shared/value-objects/facebook.constants";
import { In, Repository } from "typeorm";
import { FacebookConversationEntity } from "../facebook-conversations/entities/facebook-conversation.entity";
import { FacebookRequestDto } from "../facebook/dto";
import { FacebookConversation } from "../facebook/types/facebook-conversation.type";
import { FacebookPage } from "../facebook/types/facebook-page.type";
import { FacebookResponse } from "../facebook/types/facebook-response.type";
import { FacebookPageWithStatus } from "./dto/facebook-page-with-status.dto";

@Injectable()
export class FacebookPagesService {
  private readonly logger = new Logger(FacebookPagesService.name);

  constructor(
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    private readonly notificationService: NotificationService,
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
    @InjectRepository(FacebookConversationEntity)
    private readonly facebookConversationRepo: Repository<FacebookConversationEntity>,
  ) {}

  async getPages(
    userId: number,
    dto: FacebookRequestDto,
  ): Promise<FacebookResponse<FacebookPageWithStatus>> {
    try {
      if (!dto.accessToken) throw new NotFoundException("Missing");

      const cacheKey = buildCacheKey(`${FACEBOOK_PAGES_QUERY}:${userId}`, {
        accessToken: dto.accessToken,
        after: dto.after,
      });

      const cached =
        await this.cacheService.get<FacebookResponse<FacebookPageWithStatus>>(
          cacheKey,
        );

      if (cached) return cached;

      const params: Record<string, string | number | string[] | undefined> = {
        access_token: dto.accessToken,
        fields: dto.fields ?? FACEBOOK_PAGES_FIELDS,
        limit: dto.limit ?? FACEBOOK_DEFAULT_LIMIT,
      };

      if (dto.after) params.after = dto.after;
      if (dto.before) params.before = dto.before;

      const { data } = await this.http.axiosRef.get<
        FacebookResponse<FacebookPage>
      >(FACEBOOK_PAGES_ENDPOINT, {
        params,
        headers: { "Cache-Control": "no-store" },
      });

      const pages = data?.data ?? [];
      if (pages.length === 0) {
        return { data: [], paging: data?.paging };
      }

      const pageIds = pages.map((p) => p.id);

      const qb = this.accountChannelRepo
        .createQueryBuilder("ac")
        .innerJoin(Channel, "ch", "ch.id = ac.channelId")
        .where("ac.accountId = :accountId", {
          accountId: dto.internalAccountId,
        })
        .andWhere("ch.provider = :provider", {
          provider: ChannelProviderEnum.FACEBOOK,
        })
        .andWhere("ac.userId = :userId", { userId })
        .andWhere("ch.providerId IN (:...pageIds)", { pageIds })
        .select([
          "ac.id AS accountChannelId",
          "ac.isActive AS isActive",
          "ch.id AS channelId",
          "ch.providerId AS providerId",
        ]);

      const rows = await qb.getRawMany<{
        isActive: number;
        providerId: string;
      }>();

      const byProviderId = new Map(rows.map((r) => [r.providerId, r]));

      const annotated: FacebookPageWithStatus[] = pages.map((p) => {
        const hit = byProviderId.get(p.id);
        return {
          ...p,
          isConnected: hit?.isActive === 1 ? true : false,
          initialConnected: hit?.isActive === 1 ? true : false,
        };
      });

      const result = { data: annotated, paging: data?.paging };

      await this.cacheService.set(cacheKey, result, {
        ttlSeconds: TTL_DEFAULT,
        tags: [`${FACEBOOK_PAGES_QUERY}`, `${FACEBOOK_PAGES_QUERY}:${userId}`],
      });

      return result;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }

  async connectPages(
    userId: number,
    accountId: number,
    pages: FacebookPageWithStatus[],
  ): Promise<HttpResult> {
    await this.cacheService.deleteKeysByTag(FACEBOOK_PAGES_QUERY);

    for (const page of pages) {
      try {
        // 1. Tìm channel đã tồn tại theo providerId
        let channel = await this.channelRepo.findOne({
          where: {
            providerId: page.id,
            provider: ChannelProviderEnum.FACEBOOK,
          },
        });

        // 2. Nếu chưa có thì tạo mới channel
        if (!channel) {
          channel = this.channelRepo.create({
            accountId: accountId,
            providerId: page.id,
            providerName: page.name,
            providerCategory: page.category,
            provider: ChannelProviderEnum.FACEBOOK,
          });

          channel = await this.channelRepo.save(channel);
        }

        // 3. Kiểm tra accountChannel
        const existingAccountChannel = await this.accountChannelRepo.findOne({
          where: {
            userId,
            accountId,
            channelId: channel.id,
          },
        });

        if (existingAccountChannel) {
          // 4. Nếu tồn tại → cập nhật isActive = true + token mới (nếu cần)
          existingAccountChannel.isActive = true;
          existingAccountChannel.accessToken = page.access_token;
          existingAccountChannel.tasks = page.tasks;
          existingAccountChannel.businessId = page.business?.id;
          existingAccountChannel.businessName = page.business?.name;

          await this.accountChannelRepo.save(existingAccountChannel);
        } else {
          // 5. Nếu chưa có → tạo mới
          await this.accountChannelRepo.insert({
            userId,
            accountId,
            channelId: channel.id,
            accessToken: page.access_token,
            isActive: true,
            tasks: page.tasks,
            businessId: page.business?.id,
            businessName: page.business?.name,
          });
        }

        // Xử lý cuộc hội thoại
        const fbConversations: any[] = [];
        //   await this.fetchAllFacebookConversations(
        //   page.access_token,
        //   page.id,
        // );
        this.logger.debug(
          `Fetched ${fbConversations?.length} conversations from page ${page.id}`,
        );

        if (!channel) {
          console.warn(`Không tìm thấy channel cho pageId ${page.id}`);
          continue;
        }

        for (const fbConv of fbConversations) {
          // 🔄 Mapping dữ liệu từ Facebook -> dạng lưu vào DB
          const conversationId = fbConv.id;
          const snippet = fbConv.snippet;
          const unreadCount = fbConv.unread_count || 0;
          const lastMessageAt = fbConv.updated_time
            ? new Date(fbConv.updated_time)
            : undefined;

          // 🎯 Xác định người dùng chính (thường là user gửi tin nhắn)
          const psid = fbConv.participants?.data?.[0]?.id ?? null;
          const userName = fbConv.participants?.data?.[0]?.name ?? null;

          if (!psid) {
            console.warn(
              `Không tìm thấy PSID trong conversation ${conversationId}`,
            );
            continue;
          }

          // Kiểm tra tồn tại
          const existing = await this.facebookConversationRepo.findOne({
            where: {
              conversationId,
              channelId: channel.id,
            },
          });

          if (existing) {
            await this.facebookConversationRepo.update(
              { id: existing.id },
              {
                snippet,
                unreadCount,
                lastMessageAt,
                userName,
              },
            );
          } else {
            await this.facebookConversationRepo.insert({
              conversationId,
              psid,
              userName,
              snippet,
              unreadCount,
              lastMessageAt,
              channelId: channel.id,
            });
          }
        }

        this.notificationService.notifyUser(userId, {
          type: NotificationType.SUCCESS,
          status: NotificationStatus.SUCCESS,
          title: `Kết nối page ${page.name}`,
          content: `Bạn đã kết nối thành công. Lưu ${fbConversations?.length || 0} cuộc hội thoại vào hệ thống`,
        });
      } catch (error) {
        this.notificationService.notifyUser(userId, {
          type: NotificationType.ERROR,
          status: NotificationStatus.FAILED,
          title: `Kết nối page ${page.name}`,
          content: `Bạn đã kết nối thất bại. ${error.message}`,
        });
        continue;
      }
    }

    return {
      success: true,
      message: "Pages connected and conversations synced.",
    };
  }

  async disconnectPages(
    userId: number,
    accountId: number,
    pages: FacebookPageWithStatus[],
  ): Promise<HttpResult> {
    if (!pages?.length) {
      return { success: false, message: "No pages provided" };
    }

    await this.cacheService.deleteKeysByTag(FACEBOOK_PAGES_QUERY);

    // 1) Lấy danh sách channel theo providerId (id của Facebook Page)
    const providerIds = pages.map((p) => String(p.id));
    const channels = await this.channelRepo.find({
      select: ["id", "providerId"],
      where: {
        provider: ChannelProviderEnum.FACEBOOK,
        providerId: In(providerIds),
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
    const result = await this.accountChannelRepo
      .createQueryBuilder()
      .update(AccountChannel)
      .set({ isActive: false })
      .where("userId = :userId", { userId })
      .andWhere("accountId = :accountId", { accountId })
      .andWhere("channelId IN (:...channelIds)", { channelIds })
      .execute();

    return {
      success: true,
      message: "Disconnected pages successfully",
      data: {
        requestedProviderIds: providerIds,
        channelIds,
        affected: result.affected ?? 0,
      },
    };
  }

  private async fetchAllFacebookConversations(
    pageAccessToken: string,
    pageId: string,
  ): Promise<FacebookConversation[]> {
    const baseUrl = `${FACEBOOK_GRAPH_API_URL}/${pageId}/conversations`;

    let nextUrl: string | null = baseUrl;
    const allConversations: FacebookConversation[] = [];

    let params: Record<string, any> = {
      fields: FACEBOOK_CONVERSATION_FIELDS,
      limit: FACEBOOK_DEFAULT_LIMIT + 150,
      access_token: pageAccessToken,
    };

    while (nextUrl) {
      try {
        const response = await this.http.axiosRef.get<
          FacebookResponse<FacebookConversation>
        >(nextUrl, {
          params,
        });

        const data = response.data;
        allConversations.push(...data.data);

        this.logger.debug(
          `Fetched conversations ${pageId} url: ${data.paging?.next}`,
        );

        if (data.paging?.next) {
          const url = new URL(data.paging.next);
          nextUrl = `${url.origin}${url.pathname}`;
          params = Object.fromEntries(url.searchParams.entries());
        } else {
          nextUrl = null;
        }
      } catch (error) {
        throw new Error(
          `Lỗi khi gọi Facebook API conversations (pageId: ${pageId}):`,
          error?.response?.data || error.message,
        );
      }
    }

    return allConversations;
  }
}
