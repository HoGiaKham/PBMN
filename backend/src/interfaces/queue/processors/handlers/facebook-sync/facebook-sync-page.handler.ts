import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { ChannelsService } from "src/domains/channels/channels.service";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import { FacebookConversationService } from "src/domains/facebook-domain/facebook-conversations/facebook-conversation.service";
import { NotificationStatus } from "src/domains/notifications/enums/notification-status.enum";
import { NotificationType } from "src/domains/notifications/enums/notification-type.enum";
import { NotificationService } from "src/domains/notifications/notifications.service";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { SyncPageJob } from "../../../interfaces/facebook-sync-jobs";
import { IJobHandler } from "../../../interfaces/job-handler.interface";
import { ChannelWebhookStatusEnum } from "src/domains/channels/types/channel-webhook-status.enum";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { FACEBOOK_PAGES_QUERY } from "src/shared/value-objects/cache.constants";

@Injectable()
export class FacebookSyncPageHandler implements IJobHandler<SyncPageJob> {
  private readonly logger = new Logger(FacebookSyncPageHandler.name);
  readonly key = JOBS.SYNC_PAGE;

  constructor(
    private readonly http: HttpService,
    private readonly facebookConversationService: FacebookConversationService,
    private readonly notificationService: NotificationService,
    private readonly cacheService: CacheService,
    private readonly channelService: ChannelsService,
  ) {}

  async handle(job: Job<SyncPageJob>) {
    const { userId, channelId, page, accessToken } = job.data;
    const pageId = page.id;
    this.logger.log(`Start syncing page conversations: pageId=${pageId}`);
    await this.cacheService.deleteKeysByTag(
      `${FACEBOOK_PAGES_QUERY}:${userId}`,
    );
    await this.subscribePageWebhook(channelId, pageId, accessToken);
    await this.syncPageConversations(userId, pageId, accessToken);
    this.logger.log(`Done syncing conversations for page ${pageId}`);
    return { ok: true, pageId };
  }

  private async subscribePageWebhook(
    channelId: number,
    pageId: string,
    accessToken: string,
  ) {
    const url = `${FACEBOOK_GRAPH_API_URL}/${pageId}/subscribed_apps`;
    try {
      const result = await this.http.axiosRef.post(
        url,
        {},
        {
          params: {
            subscribed_fields:
              "messages,messaging_postbacks,message_deliveries,message_reads,messaging_handovers",
            access_token: accessToken,
          },
        },
      );

      if (result.data?.success === true) {
        await this.channelService.updateWebhookStatus(
          channelId,
          ChannelWebhookStatusEnum.ACTIVE,
        );
        this.logger.log(`Subscribed webhook for page ${pageId} successfully`);
      } else {
        // ⚠️ Nếu response không phải true, ghi log + đánh dấu error
        this.logger.warn(
          `Unexpected response when subscribing webhook for page ${pageId}: ${JSON.stringify(
            result.data,
          )}`,
        );

        await this.channelService.updateWebhookStatus(
          channelId,
          ChannelWebhookStatusEnum.ERROR,
        );
      }
    } catch (error) {
      this.logger.error(
        `Failed to subscribe webhook for page ${pageId}: ${error.message}`,
      );
    }
  }

  private async syncPageConversations(
    userId: number,
    pageId: string,
    accessToken: string,
  ) {
    const fields = "id,snippet,unread_count,updated_time,participants";
    const url = `${FACEBOOK_GRAPH_API_URL}/${pageId}/conversations`;

    try {
      let nextUrl: string | null =
        `${url}?fields=${fields}&limit=50&access_token=${accessToken}`;

      // Lấy channel trước để tránh gọi nhiều lần
      const channel = await this.channelService.getByProviderId(
        pageId,
        ChannelProviderEnum.FACEBOOK,
      );
      if (!channel) {
        this.logger.warn(`No channel found for page ${pageId}`);
        return;
      }
      let size = 0;
      while (nextUrl) {
        const { data } = await this.http.axiosRef.get(nextUrl);
        const conversations = data?.data ?? [];
        if (conversations.length === 0) break;
        size += conversations.length;

        // Mapping dữ liệu → gọi service upsertMany
        const mapped = conversations
          .map((conv) => {
            const psid = conv.participants?.data?.[0]?.id ?? null;
            if (!psid) return null;

            return {
              conversationId: conv.id,
              psid,
              userName: conv.participants?.data?.[0]?.name ?? null,
              snippet: conv.snippet,
              unreadCount: conv.unread_count || 0,
              lastMessageAt: conv.updated_time
                ? new Date(conv.updated_time)
                : undefined,
              channelId: channel.id,
            };
          })
          .filter(Boolean) as any[];

        await this.facebookConversationService.upsertMany(mapped);
        nextUrl = data.paging?.next ?? null;
      }
      await this.notificationService.notifyUser(userId, {
        status: NotificationStatus.SUCCESS,
        type: NotificationType.SUCCESS,
        title: `Đồng bộ cuộc hội thoại ${channel.providerName}`,
        content: `Tài khoản đã đồng bộ ${size} cuộc hội thoại`,
      });
    } catch (error) {
      await this.notificationService.notifyUser(userId, {
        status: NotificationStatus.FAILED,
        type: NotificationType.ERROR,
        title: `Đồng bộ cuộc hội thoại ${pageId}`,
        content: `Đồng bộ cuộc hội thoại thất bại. Vui lòng kiểm tra lại kết nối hoặc thử lại sau.`,
      });
      this.logger.error(
        `Failed to sync conversations for page ${pageId}: ${error.message}`,
      );
    }
  }
}
