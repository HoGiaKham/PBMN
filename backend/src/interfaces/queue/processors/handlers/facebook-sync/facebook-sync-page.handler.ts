import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { ChannelsService } from "src/domains/channels/channels.service";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import { ChannelSyncStatusEnum } from "src/domains/channels/types/enums/channel-sync-status.enum";
import { FacebookConversationService } from "src/domains/facebook-domain/facebook-conversations/facebook-conversation.service";
import { FacebookPagesService } from "src/domains/facebook-domain/facebook-pages/facebook-pages.service";
import { FacebookWebhookService } from "src/domains/facebook-domain/facebook-webhook/facebook-webhook.service";
import { NotificationStatus } from "src/domains/notifications/enums/notification-status.enum";
import { NotificationType } from "src/domains/notifications/enums/notification-type.enum";
import { NotificationService } from "src/domains/notifications/notifications.service";
import {
  FACEBOOK_GRAPH_API_URL,
  FACEBOOK_WEBHOOK_DEFAULT_FIELDS,
} from "src/shared/value-objects/facebook.constants";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { SyncPageJob } from "../../../interfaces/facebook-sync-jobs";
import { IJobHandler } from "../../../interfaces/job-handler.interface";
import { CacheService } from "src/infrastructure/cache/cache.service";

@Injectable()
export class FacebookSyncPageHandler implements IJobHandler<SyncPageJob> {
  private readonly logger = new Logger(FacebookSyncPageHandler.name);
  readonly key = JOBS.SYNC_PAGE;

  constructor(
    private readonly http: HttpService,
    private readonly facebookConversationService: FacebookConversationService,
    private readonly facebookWebhookService: FacebookWebhookService,
    private readonly facebookPagesService: FacebookPagesService,
    private readonly notificationService: NotificationService,
    private readonly cacheService: CacheService,
    private readonly channelService: ChannelsService,
  ) {}

  async handle(job: Job<SyncPageJob>) {
    const { userId, accountId, channelId, page, accessToken } = job.data;
    const pageId = page.id;
    this.logger.log(`Start syncing page conversations: pageId=${pageId}`);
    
    try {
      await this.subscribePageWebhook(userId, channelId, pageId, accessToken);
      await this.syncPageConversations(userId, channelId, accountId, pageId, accessToken);
      
      // ✅ Update syncStatus thành SUCCESS khi đồng bộ thành công
      await this.updateSyncStatus(
        userId,
        accountId,
        channelId,
        ChannelSyncStatusEnum.SUCCESS,
        "Đồng bộ thành công",
      );
      
      this.logger.log(`Done syncing conversations for page ${pageId}`);
      return { ok: true, pageId };
    } catch (error) {
      // ❌ Update syncStatus thành FAILED khi có lỗi
      await this.updateSyncStatus(
        userId,
        accountId,
        channelId,
        ChannelSyncStatusEnum.FAILED,
        `Đồng bộ thất bại: ${error.message}`,
      );
      
      this.logger.error(`Failed to sync page ${pageId}: ${error.message}`);
      throw error; // Re-throw để BullMQ biết job failed
    }
  }

  private async subscribePageWebhook(
    userId: number,
    channelId: number,
    pageId: string,
    accessToken: string,
  ) {
    try {
      const result = await this.facebookWebhookService.subscribeToWebhook(
        userId,
        {
          pageId,
          accessToken,
          subscribedFields: FACEBOOK_WEBHOOK_DEFAULT_FIELDS,
        },
      );

      if (result.success) {
        this.logger.log(
          `Subscribed webhook for page ${pageId} successfully with fields: ${result.subscribedFields?.join(", ")}`,
        );
      } else {
        this.logger.warn(
          `Failed to subscribe webhook for page ${pageId}: ${result.message}`,
        );
      }
    } catch (error) {
      this.logger.error(
        `Failed to subscribe webhook for page ${pageId}: ${error.message}`,
      );
    }
  }

  private async updateSyncStatus(
    userId: number,
    accountId: number,
    channelId: number,
    status: ChannelSyncStatusEnum,
    message: string,
  ) {
    try {
      await this.facebookPagesService.updateSyncStatus(
        userId,
        accountId,
        channelId,
        status,
        message,
      );
    } catch (error) {
      this.logger.error(
        `Failed to update sync status for channelId=${channelId}: ${error.message}`,
      );
    }
  }

  private async syncPageConversations(
    userId: number,
    channelId: number,
    accountId: number,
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
          .map((conv: any) => {
            const participants = conv.participants?.data ?? [];
            const userParticipant = participants.find(
              (p: any) => p.id !== pageId,
            );

            if (!userParticipant?.id) return null;

            return {
              conversationId: conv.id,
              psid: userParticipant.id,
              userName: userParticipant.name,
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
