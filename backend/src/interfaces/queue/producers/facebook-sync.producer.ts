import { InjectQueue } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { Queue } from "bullmq";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";
import {
  SyncAccountJob,
  SyncAdAccountJob,
  SyncCampaignsJob,
  SyncPageJob,
} from "../interfaces/facebook-sync-jobs";
import { formatTimestampKeyForQueue } from "src/common/helper/date-time.helper";

/**
 * FacebookSyncProducer
 * -----------------------
 * Service chịu trách nhiệm đưa các tác vụ đồng bộ Facebook vào hàng đợi để xử lý nền:
 * - Kết nối tài khoản Page (Facebook Page)
 * - Kết nối tài khoản quảng cáo (Ad Account)
 * - Đồng bộ dữ liệu chiến dịch (Campaign) từ tài khoản quảng cáo
 *
 * Việc đẩy các tác vụ này vào queue giúp tránh xử lý nặng trong luồng HTTP chính.
 */
@Injectable()
export class FacebookSyncProducer {
  private readonly logger = new Logger(FacebookSyncProducer.name);

  constructor(
    @InjectQueue(QUEUES.FACEBOOK_SYNC) private readonly queue: Queue,
  ) {}

  /**
   * Job: SYNC_ACCOUNT
   * --------------------
   * Được gọi sau khi người dùng kết nối tài khoản Facebook (qua OAuth)
   * để đồng bộ thông tin các Page mà người dùng đã cấp quyền cho ứng dụng.
   *
   * Mỗi tài khoản nội bộ tương ứng với một lần đồng bộ toàn bộ page.
   */
  enqueueConnectAccount(payload: SyncAccountJob) {
    const timestamp = formatTimestampKeyForQueue();

    this.logger.debug(
      "[Producer] enqueueConnectAccount",
      `${JOBS.SYNC_ACCOUNT}:${payload.userId}:${payload.accountId}:${timestamp}`,
    );

    return this.queue.add(JOBS.SYNC_ACCOUNT, payload, {
      jobId: `${JOBS.SYNC_ACCOUNT}:user_${payload.userId}:account_${payload.accountId}:${timestamp}`,
    });
  }

  /**
   * Job: SYNC_AD_ACCOUNT
   * -----------------------
   * Được gọi khi người dùng chọn và kết nối các tài khoản quảng cáo (Facebook Ad Accounts).
   * Job này sẽ tạo hoặc cập nhật các bản ghi AdChannel và AccountAdChannel,
   * đồng thời chuẩn bị cho việc đồng bộ chiến dịch sau này.
   */
  enqueueConnectAdAccount(payload: SyncAdAccountJob) {
    const timestamp = formatTimestampKeyForQueue();

    this.logger.debug(
      "[Producer] enqueueConnectAdAccount",
      `${JOBS.SYNC_AD_ACCOUNT}:${payload.userId}:${payload.accountId}:${timestamp}`,
    );

    return this.queue.add(JOBS.SYNC_AD_ACCOUNT, payload, {
      jobId: `${JOBS.SYNC_AD_ACCOUNT}:user_${payload.userId}:account_${payload.accountId}:${timestamp}`,
    });
  }

  /**
   * Job: SYNC_PAGE
   * Kết nối một Page cụ thể mà người dùng chọn.
   * Job này được gọi sau khi user chọn page để kết nối vào hệ thống.
   *
   * Rate limiting: Max 5 concurrent sync jobs để tránh deadlock
   */
  async enqueueConnectPage(payload: SyncPageJob): Promise<void> {
    this.logger.debug(
      "[Producer] enqueueConnectPage",
      `${JOBS.SYNC_PAGE}:page_${payload.page.id}`,
    );

    // Add job với concurrency limit và delay
    await this.queue.add(JOBS.SYNC_PAGE, payload, {
      jobId: `${JOBS.SYNC_PAGE}:page_${payload.page.id}`,
      // Retry exactly once for infra issues (total 2 attempts: initial + 1 retry)
      attempts: 2,
      backoff: {
        type: "exponential",
        delay: 5000, // 5s base delay
      },
      // Stagger job start times để giảm database contention
      delay: Math.floor(Math.random() * 2000), // Random delay 0-2s
      removeOnComplete: true,
      // Keep Redis clean; failures will be reflected in DB logs/status updates
      removeOnFail: true,
    });

    this.logger.log(`Enqueued sync page job for channel ${payload.channelId}`);
  }

  /**
   * Job: SYNC_CAMPAIGNS
   * -----------------------
   * Được gọi để đồng bộ dữ liệu chiến dịch từ một tài khoản quảng cáo cụ thể.
   * Thường được gọi sau khi tài khoản quảng cáo đã được kết nối thành công.
   */
  enqueueSyncFbCampaigns(payload: SyncCampaignsJob) {
    this.logger.debug(
      "[Producer] enqueueSyncFbCampaigns",
      `${JOBS.SYNC_CAMPAIGNS}:user_${payload.userId}:account_${payload.accountId}:${payload.providerChannelId}:campaigns`,
    );

    return this.queue.add(JOBS.SYNC_CAMPAIGNS, payload, {
      jobId: `${JOBS.SYNC_CAMPAIGNS}:user_${payload.userId}:account_${payload.accountId}:${payload.providerChannelId}:campaigns`,
    });
  }
}
