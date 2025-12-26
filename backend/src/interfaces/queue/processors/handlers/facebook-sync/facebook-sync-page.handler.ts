import { HttpService } from "@nestjs/axios";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { AxiosResponse } from "axios";
import { Job } from "bullmq";
import { ChannelProviderEnum } from "src/domains/channels/application/shared/types/channel-provider.type";
import { ChannelSyncStatusEnum } from "src/domains/channels/application/shared/types/enums/channel-sync-status.enum";
import { GetChannelByProviderIdUseCase } from "src/domains/channels/application/use-cases/get-channel-by-provider-id.usecase";
import {
  ChannelSyncLogEntity,
  SyncLogStatus,
} from "src/domains/channels/domain/entities/channel-sync-log.entity";
import { IChannelSyncLogRepository } from "src/domains/channels/domain/repositories/channel-sync-log.repository.interface";
import { UpsertManyConversationsUseCase } from "src/domains/facebook-domain/facebook-conversations/application/use-cases/upsert-many-conversations.usecase";
import { UpdateSyncStatusUseCase } from "src/domains/facebook-domain/facebook-pages/application/use-cases/update-sync-status.usecase";
import { FacebookSyncProducer } from "src/interfaces/queue/producers/facebook-sync.producer";
import { ChannelSyncLogRepositoryToken } from "src/shared/tokens/di.tokens";
import {
  FACEBOOK_CONVERSATION_FIELDS_BASE,
  FACEBOOK_GRAPH_API_URL,
} from "src/shared/value-objects/facebook.constants";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { SyncPageJob } from "../../../interfaces/facebook-sync-jobs";
import { IJobHandler } from "../../../interfaces/job-handler.interface";

// Maximum time (30s) a single sync iteration can run before being rescheduled
const TIME_LIMIT_MS = 3 * 60 * 1000;
// Upper bound on how many times we allow rescheduling due to the time limit
const MAX_TIME_REQUEUE = 50;
// Limit the number of enqueue retries triggered by downstream API failures
const MAX_API_REQUEUE = 2;
// Number of in-memory retry attempts before we enqueue the job again
const API_ATTEMPTS_PER_JOB = 3;
// Delay between request retries when calling the Facebook API
const API_RETRY_DELAY_MS = 500;
// Page size when requesting conversation batches from Facebook
const PAGE_LIMIT = 100;

@Injectable()
export class FacebookSyncPageHandler implements IJobHandler<SyncPageJob> {
  private readonly logger = new Logger(FacebookSyncPageHandler.name);
  readonly key = JOBS.SYNC_PAGE;

  constructor(
    private readonly http: HttpService,
    private readonly updateSyncStatusUseCase: UpdateSyncStatusUseCase,
    private readonly getChannelByProviderIdUseCase: GetChannelByProviderIdUseCase,
    private readonly producer: FacebookSyncProducer,
    @Inject(ChannelSyncLogRepositoryToken)
    private readonly syncLogRepo: IChannelSyncLogRepository,
    private readonly upsertManyConversationsUseCase: UpsertManyConversationsUseCase,
  ) {}

  async handle(job: Job<SyncPageJob>) {
    const payload = job.data;
    const startTime = Date.now();
    const pageId = payload.page.id;
    const retryCount = payload.retry ?? 0;
    let processedCount = payload.processedCount ?? 0;
    let latestConversationTimestamp = payload.latestMessageAt
      ? new Date(payload.latestMessageAt)
      : null;

    const syncLogId = await this.ensureSyncLog(payload, new Date(startTime));
    if (syncLogId) {
      await this.updateSyncLog(syncLogId, {
        status: SyncLogStatus.PROCESSING,
        message:
          retryCount > 0 || payload.currentUrl
            ? `Tiếp tục đồng bộ... (retry=${retryCount})`
            : "Đang đồng bộ dữ liệu Facebook",
        successCount: processedCount,
        lastProcessedUrl: payload.currentUrl ?? undefined,
      });
    }

    try {
      const channel = await this.getChannelByProviderIdUseCase.execute(
        pageId,
        ChannelProviderEnum.FACEBOOK,
      );
      const lastSyncedAt = channel.lastSyncedAt ?? null;

      await this.updateChannelStatus(
        payload.userId,
        payload.channelId,
        pageId,
        ChannelSyncStatusEnum.SYNCING,
        { updateLastSyncedAt: false },
      );

      let nextUrl =
        payload.currentUrl || this.buildInitialUrl(pageId, payload.accessToken);

      while (nextUrl) {
        if (Date.now() - startTime >= TIME_LIMIT_MS) {
          await this.handleTimeLimitExceeded(
            payload,
            nextUrl,
            retryCount,
            syncLogId,
            processedCount,
            latestConversationTimestamp,
          );
          await this.updateChannelStatus(
            payload.userId,
            payload.channelId,
            pageId,
            ChannelSyncStatusEnum.QUEUED,
            { updateLastSyncedAt: false },
          );
          return { status: "requeued-time-limit" };
        }

        const currentApiRetry = payload.apiRetry ?? 0;
        const response = await this.fetchConversationsWithRetry(
          payload,
          nextUrl,
          currentApiRetry,
          syncLogId,
          processedCount,
          latestConversationTimestamp ?? null,
        );

        if (!response) {
          // Đã enqueue lại do lỗi API
          return { status: "requeued-api-failure" };
        }

        // Thành công -> reset apiRetry khi cần enqueue tiếp theo
        payload.apiRetry = 0;

        const conversations = response.data?.data ?? [];

        if (conversations.length === 0) {
          await this.finishSuccessfulSync(
            payload,
            syncLogId,
            processedCount,
            latestConversationTimestamp,
          );
          return { status: "completed" };
        }

        const batchSaved = await this.saveConversations(
          conversations,
          pageId,
          channel.id,
        );
        processedCount += batchSaved;
        const batchLatestTimestamp =
          this.getLatestConversationTimestamp(conversations);
        if (
          batchLatestTimestamp &&
          (!latestConversationTimestamp ||
            batchLatestTimestamp > latestConversationTimestamp)
        ) {
          latestConversationTimestamp = batchLatestTimestamp;
        }
        await this.updateSyncLog(syncLogId, {
          successCount: processedCount,
          lastProcessedUrl: nextUrl,
          message: `Đang đồng bộ... (${processedCount} hội thoại)`,
        });

        const oldestConversationTimestamp =
          this.getOldestConversationTimestamp(conversations);
        const nextPageUrl = response.data?.paging?.next ?? null;

        if (
          this.shouldStopSync(
            lastSyncedAt,
            oldestConversationTimestamp,
            nextPageUrl,
          )
        ) {
          await this.finishSuccessfulSync(
            payload,
            syncLogId,
            processedCount,
            latestConversationTimestamp,
          );
          return { status: "completed" };
        }

        await this.updateSyncLog(syncLogId, {
          successCount: processedCount,
          lastProcessedUrl: nextPageUrl ?? undefined,
        });

        nextUrl = nextPageUrl;
      }

      await this.finishSuccessfulSync(
        payload,
        syncLogId,
        processedCount,
        latestConversationTimestamp,
      );
      return { status: "completed" };
    } catch (error) {
      this.logger.error(error);
      await this.failSync(
        payload,
        `Unexpected error: ${error?.message ?? "Unknown error"}`,
        error,
        syncLogId,
        processedCount,
      );
      return { status: "failed" };
    }
  }

  private buildInitialUrl(pageId: string, accessToken: string): string {
    const params = new URLSearchParams({
      fields: FACEBOOK_CONVERSATION_FIELDS_BASE,
      limit: PAGE_LIMIT.toString(),
      access_token: accessToken,
    });
    return `${FACEBOOK_GRAPH_API_URL}/${pageId}/conversations?${params.toString()}`;
  }

  private async fetchConversationsWithRetry(
    payload: SyncPageJob,
    url: string,
    apiRetryCount: number,
    syncLogId?: string,
    processedCount?: number,
    latestConversationTimestamp: Date | null = null,
  ): Promise<AxiosResponse<any> | null> {
    for (let attempt = 1; attempt <= API_ATTEMPTS_PER_JOB; attempt++) {
      try {
        return await this.http.axiosRef.get(url);
      } catch (error) {
        const isLastAttempt = attempt === API_ATTEMPTS_PER_JOB;
        if (!isLastAttempt) {
          await this.delay(API_RETRY_DELAY_MS);
          continue;
        }

        const totalApiRetry = apiRetryCount;
        if (totalApiRetry >= MAX_API_REQUEUE) {
          await this.failSync(
            payload,
            `API request kept failing after ${API_ATTEMPTS_PER_JOB * (totalApiRetry + 1)} attempts`,
            error,
          );
          return null;
        }

        await this.requeueAfterApiFailure(
          payload,
          url,
          totalApiRetry,
          error,
          syncLogId,
          processedCount ?? 0,
          latestConversationTimestamp ?? null,
        );
        return null;
      }
    }

    return null;
  }

  private async saveConversations(
    conversations: any[],
    pageId: string,
    channelId: string,
  ): Promise<number> {
    const mapped = conversations
      .map((conv: any) => {
        const participants = conv.participants?.data ?? [];
        const userParticipant = participants.find(
          (participant: any) => participant.id !== pageId,
        );

        if (!userParticipant?.id) {
          return null;
        }

        // Kiểm tra nếu updated_time trong khoảng 3 ngày gần đây
        const lastMessageAt = conv.updated_time
          ? new Date(conv.updated_time)
          : undefined;
        
        let unreadCount = 0;
        if (lastMessageAt) {
          // Normalize về start of day để chỉ so sánh ngày tháng năm, không tính giờ
          const lastMessageDateOnly = new Date(
            lastMessageAt.getFullYear(),
            lastMessageAt.getMonth(),
            lastMessageAt.getDate(),
          );
          
          const threeDaysAgo = new Date();
          threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
          threeDaysAgo.setHours(0, 0, 0, 0);
          
          // Nếu trong khoảng 3 ngày gần đây thì lấy unread_count, không thì 0
          if (lastMessageDateOnly >= threeDaysAgo) {
            unreadCount = conv.unread_count || 0;
          }
        }

        return {
          conversationId: conv.id,
          psid: userParticipant.id,
          userName: userParticipant.name,
          snippet: conv.snippet,
          unreadCount,
          lastMessageAt,
          channelId,
        };
      })
      .filter(Boolean);

    if (!mapped.length) {
      return 0;
    }

    await this.upsertManyConversationsUseCase.execute(mapped as any);

    return mapped.length;
  }

  private shouldStopSync(
    lastSyncedAt: Date | null,
    oldestConversationTimestamp: Date | null,
    nextPageUrl: string | null,
  ): boolean {
    if (!lastSyncedAt) {
      return !nextPageUrl;
    }

    if (!oldestConversationTimestamp) {
      return !nextPageUrl;
    }

    return oldestConversationTimestamp <= lastSyncedAt;
  }

  private getOldestConversationTimestamp(conversations: any[]): Date | null {
    if (!conversations.length) return null;
    const oldest = conversations[conversations.length - 1];
    return oldest?.updated_time ? new Date(oldest.updated_time) : null;
  }

  private async handleTimeLimitExceeded(
    payload: SyncPageJob,
    url: string,
    retryCount: number,
    syncLogId: string | undefined,
    processedCount: number,
    latestConversationTimestamp: Date | null,
  ): Promise<void> {
    if (retryCount >= MAX_TIME_REQUEUE) {
      await this.failSync(
        payload,
        `Time limit exceeded after ${MAX_TIME_REQUEUE} enqueue retries`,
        undefined,
        syncLogId,
        processedCount,
      );
      return;
    }

    await this.updateSyncLog(syncLogId, {
      status: SyncLogStatus.QUEUED,
      message: "Tạm dừng sau 30 giây, sẽ tiếp tục đồng bộ...",
      lastProcessedUrl: url,
      successCount: processedCount,
    });

    await this.producer.enqueueConnectPage(
      {
        ...payload,
        currentUrl: url,
        retry: retryCount + 1,
        apiRetry: 0,
        syncLogId,
        processedCount,
        latestMessageAt: latestConversationTimestamp
          ? latestConversationTimestamp.toISOString()
          : payload.latestMessageAt,
      },
      { priority: 10 },
    );
  }

  private async requeueAfterApiFailure(
    payload: SyncPageJob,
    url: string,
    apiRetryCount: number,
    error: any,
    syncLogId: string | undefined,
    processedCount: number,
    latestConversationTimestamp: Date | null,
  ): Promise<void> {
    const statusCode = error?.response?.status;
    await this.updateSyncLog(syncLogId, {
      status: SyncLogStatus.QUEUED,
      message: `Gặp lỗi API (${statusCode ?? "unknown"}), sẽ thử lại`,
      failedUrl: url,
      httpStatusCode: statusCode,
      errorMessage: error?.message,
      successCount: processedCount,
    });

    await this.producer.enqueueConnectPage(
      {
        ...payload,
        currentUrl: url,
        apiRetry: apiRetryCount + 1,
        retry: payload.retry ?? 0,
        syncLogId,
        processedCount,
        latestMessageAt: latestConversationTimestamp
          ? latestConversationTimestamp.toISOString()
          : payload.latestMessageAt,
      },
      { priority: 1 },
    );

    await this.updateChannelStatus(
      payload.userId,
      payload.channelId,
      payload.page.id,
      ChannelSyncStatusEnum.QUEUED,
      { updateLastSyncedAt: false },
    );
  }

  private async finishSuccessfulSync(
    payload: SyncPageJob,
    syncLogId: string | undefined,
    processedCount: number,
    latestConversationTimestamp: Date | null,
  ): Promise<void> {
    await this.updateSyncLog(syncLogId, {
      status: SyncLogStatus.SUCCESS,
      successCount: processedCount,
      message: `Đồng bộ hoàn tất (${processedCount} hội thoại)`,
      completedAt: new Date(),
      lastProcessedUrl: undefined,
    });

    await this.updateChannelStatus(
      payload.userId,
      payload.channelId,
      payload.page.id,
      ChannelSyncStatusEnum.SUCCESS,
      {
        updateLastSyncedAt: !!latestConversationTimestamp,
        lastSyncedAt: latestConversationTimestamp ?? undefined,
      },
    );
  }

  private async failSync(
    payload: SyncPageJob,
    reason: string,
    error?: any,
    syncLogId?: string,
    processedCount: number = 0,
  ): Promise<void> {
    await this.updateSyncLog(syncLogId, {
      status: SyncLogStatus.FAILED,
      successCount: processedCount,
      message: reason,
      errorMessage: error?.message ?? reason,
      errorStack: error?.stack,
      completedAt: new Date(),
    });

    await this.updateChannelStatus(
      payload.userId,
      payload.channelId,
      payload.page.id,
      ChannelSyncStatusEnum.FAILED,
      { updateLastSyncedAt: false },
    );
  }

  private async updateChannelStatus(
    userId: string,
    channelId: string,
    pageId: string,
    status: ChannelSyncStatusEnum,
    options?: { updateLastSyncedAt?: boolean; lastSyncedAt?: Date },
  ): Promise<void> {
    try {
      await this.updateSyncStatusUseCase.execute({
        channelId,
        status,
        userId,
        pageId,
        notify: true,
        updateLastSyncedAt: options?.updateLastSyncedAt,
        lastSyncedAt: options?.lastSyncedAt,
      });
    } catch {
      return;
    }
  }

  private async ensureSyncLog(
    payload: SyncPageJob,
    startedAt: Date,
  ): Promise<string | undefined> {
    if (payload.syncLogId) {
      return payload.syncLogId;
    }

    try {
      const initialMessage = payload.currentUrl
        ? "Tiếp tục đồng bộ dữ liệu Facebook"
        : "Đang đồng bộ dữ liệu Facebook";
      const log = await this.syncLogRepo.create({
        channelId: payload.channelId,
        accountId: payload.accountId,
        status: SyncLogStatus.PROCESSING,
        message: initialMessage,
        messages: [initialMessage],
        startedAt,
        successCount: payload.processedCount ?? 0,
        failedCount: 0,
      });
      payload.syncLogId = log.id;
      return log.id;
    } catch (error) {
      this.logger.error(
        `[SyncPageHandler] failed to create sync log for channel=${payload.channelId}: ${error.message}`,
      );
      return undefined;
    }
  }

  private async updateSyncLog(
    syncLogId: string | undefined,
    data: Partial<ChannelSyncLogEntity>,
  ): Promise<void> {
    if (!syncLogId) return;

    try {
      const existing = await this.syncLogRepo.findById(syncLogId);
      if (!existing) {
        return;
      }

      const updatePayload: Partial<ChannelSyncLogEntity> = { ...data };

      if (data.message) {
        const existingMessages = Array.isArray(existing.messages)
          ? existing.messages
          : [];
        const shouldAppend =
          existingMessages[existingMessages.length - 1] !== data.message;
        updatePayload.messages = shouldAppend
          ? [...existingMessages, data.message]
          : existingMessages;
      }

      await this.syncLogRepo.update(syncLogId, updatePayload);
    } catch (error) {
      this.logger.error(
        `[SyncPageHandler] failed to update sync log ${syncLogId}: ${error.message}`,
      );
    }
  }

  private delay(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private getLatestConversationTimestamp(conversations: any[]): Date | null {
    if (!conversations.length) return null;
    let latest: Date | null = null;
    conversations.forEach((conv: any) => {
      const timestamp = conv?.updated_time ? new Date(conv.updated_time) : null;
      if (timestamp && (!latest || timestamp > latest)) {
        latest = timestamp;
      }
    });
    return latest;
  }
}
