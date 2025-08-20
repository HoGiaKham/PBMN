import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash } from 'crypto';
import {
  FACEBOOK_CONVERSATION_FIELDS,
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
  FACEBOOK_PAGES_ENDPOINT,
  FACEBOOK_PAGES_FIELDS,
} from 'src/common/constants/facebook.constants';
import { HttpResult } from 'src/common/dto/http-result.dto';
import { handleFacebookApiError } from 'src/common/helper/handle-facebook-api-error';
import { CacheService } from 'src/infrastructure/cache/cache.service';
import { Repository } from 'typeorm';
import { AccountChannel } from '../channels/entities/account-channel.entity';
import { Channel } from '../channels/entities/channel.entity';
import { FacebookConversationEntity } from '../facebook-conversations/entities/facebook-conversation.entity';
import { FacebookResponse } from '../facebook/types/facebook-response.type';
import { ConnectFacebookPageDto } from './dto/connect-page.dto';
import { FacebookPage } from './types/facebook-page.type';
import { ChannelProviderEnum } from '../channels/types/channel-provider.type';
import { CreateOrUpdateChannelDto } from '../channels/dto/create-or-update-channel.dto';
import { FacebookConversation } from '../facebook-conversations/types/facebook-conversation.type';
import { NotificationService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/enums/notification-type.enum';
import { NotificationStatus } from '../notifications/enums/notification-status.enum';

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

  async getPages(accessToken: string): Promise<FacebookResponse<FacebookPage>> {
    try {
      const hash = createHash('md5').update(accessToken).digest('hex');
      const cacheKey = `facebook:pages:${hash}`;
      const cached =
        await this.cacheService.get<FacebookResponse<FacebookPage>>(cacheKey);

      if (cached) {
        return cached;
      }

      const { data } = await this.http.axiosRef.get<
        FacebookResponse<FacebookPage>
      >(FACEBOOK_PAGES_ENDPOINT, {
        params: {
          access_token: accessToken,
          fields: FACEBOOK_PAGES_FIELDS,
          limit: 200,
        },
        headers: { 'Cache-Control': 'no-store' },
      });

      await this.cacheService.set(cacheKey, data, {
        ttlSeconds: 600,
        tags: [`facebook:pages`],
      });

      return data;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }

  async connectPages(
    userId: number,
    pages: ConnectFacebookPageDto[],
  ): Promise<HttpResult> {
    await this.cacheService.deleteKeysByTag(`facebook:pages`);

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
            accountId: page.accountId,
            providerId: page.id,
            providerName: page.name,
            providerCategory: page.category,
            providerPicture: page.pictureUrl,
            provider: ChannelProviderEnum.FACEBOOK,
          });

          channel = await this.channelRepo.save(channel);
        }

        // 3. Kiểm tra accountChannel
        const existingAccountChannel = await this.accountChannelRepo.findOne({
          where: {
            userId,
            accountId: page.accountId,
            channelId: channel.id,
          },
        });

        if (existingAccountChannel) {
          // 4. Nếu tồn tại → cập nhật isActive = true + token mới (nếu cần)
          existingAccountChannel.isActive = true;
          existingAccountChannel.accessToken = page.accessToken;

          await this.accountChannelRepo.save(existingAccountChannel);
        } else {
          // 5. Nếu chưa có → tạo mới
          await this.accountChannelRepo.insert({
            userId,
            accountId: page.accountId,
            channelId: channel.id,
            accessToken: page.accessToken,
            isActive: true,
          });
        }

        // Xử lý cuộc hội thoại
        const fbConversations = await this.fetchAllFacebookConversations(
          page.accessToken,
          page.id,
        );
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
      message: 'Pages connected and conversations synced.',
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
      limit: FACEBOOK_DEFAULT_LIMIT,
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

  private mapFacebookPagesToChannels(
    userId: number,
    accountId: number,
    pages: FacebookPage[],
  ): CreateOrUpdateChannelDto[] {
    return pages.map((page) => ({
      userId,
      accountId,
      providerId: page.id,
      providerName: page.name,
      providerCategory: page.category,
      providerPicture: page?.picture?.data?.url,
      accessToken: page.access_token,
      provider: ChannelProviderEnum.FACEBOOK,
    }));
  }
}
