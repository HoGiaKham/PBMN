import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Job } from "bullmq";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { AccountAdChannel } from "src/domains/channels/entities/account-ad-channel.entity";
import { AdChannel } from "src/domains/channels/entities/ad-channel.entity";
import { AdChannelStatus } from "src/domains/channels/types/ad-channel-status.type";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import { Repository } from "typeorm";
import { IJobHandler } from "../../../interfaces/job-handler.interface";
import { SyncAdAccountJob } from "../../../interfaces/facebook-sync-jobs";
import { FacebookSyncProducer } from "../../../producers/facebook-sync.producer";
import { NotificationPayload } from "src/shared/types/notification.type";
import { NotificationType } from "src/domains/notifications/enums/notification-type.enum";
import { NotificationStatus } from "src/domains/notifications/enums/notification-status.enum";

@Injectable()
export class FacebookSyncAdAccountHandler
  implements IJobHandler<SyncAdAccountJob>
{
  private readonly logger = new Logger(FacebookSyncAdAccountHandler.name);
  readonly key = JOBS.SYNC_AD_ACCOUNT;
  constructor(
    private readonly producer: FacebookSyncProducer,
    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,
    @InjectRepository(AccountAdChannel)
    private readonly accountAdChannelRepo: Repository<AccountAdChannel>,
  ) {}

  async handle(job: Job<SyncAdAccountJob>) {
    const { userId, accountId, accessToken, facebookAdAccount } = job.data;

    // 1. Tìm channel đã tồn tại theo providerId
    let channel = await this.adChannelRepo.findOne({
      where: {
        adProviderId: facebookAdAccount.id,
        provider: ChannelProviderEnum.FACEBOOK_AD,
      },
    });

    // 2. Nếu chưa có thì tạo mới channel
    if (!channel) {
      const newEntity = this.adChannelRepo.create({
        adProviderId: facebookAdAccount.id,
        adProviderName: facebookAdAccount.name,
        provider: ChannelProviderEnum.FACEBOOK_AD,
        status:
          facebookAdAccount.account_status === 1
            ? AdChannelStatus.ACTIVE
            : AdChannelStatus.INACTIVE,
      });
      channel = await this.adChannelRepo.save(newEntity);
    }

    // 3. Kiểm tra mapping accountAdChannel
    const existingAccountChannel = await this.accountAdChannelRepo.findOne({
      where: {
        userId,
        accountId: accountId,
        adChannelId: channel.id,
      },
    });

    if (existingAccountChannel) {
      // 4. Nếu tồn tại → cập nhật isActive và token
      existingAccountChannel.isActive = true;
      existingAccountChannel.accessToken = accessToken;
      existingAccountChannel.ownerId = facebookAdAccount.owner;
      existingAccountChannel.businessId = facebookAdAccount.business?.id;
      existingAccountChannel.businessName = facebookAdAccount.business?.name;
      existingAccountChannel.userTasks = facebookAdAccount.user_tasks;
      await this.accountAdChannelRepo.save(existingAccountChannel);
    } else {
      // 5. Nếu chưa có → tạo mới mapping
      await this.accountAdChannelRepo.insert({
        userId,
        accountId,
        adChannelId: channel.id,
        accessToken,
        isActive: true,
        ownerId: facebookAdAccount.owner,
        businessId: facebookAdAccount.business?.id,
        businessName: facebookAdAccount.business?.name,
        userTasks: facebookAdAccount.user_tasks,
      });
    }

    await job.updateProgress({
      userId,
      notification: {
        type: NotificationType.SYSTEM,
        status: NotificationStatus.SUCCESS,
        title: `Kết nối tài khoản quảng cáo thành công`,
        content: `Hệ thống đã lưu tài khoản ${facebookAdAccount.name}.`,
      } as NotificationPayload,
      step: "saved-channel",
    });

    // 6. Chuyển sang queue đồng bộ chiến dịch
    await this.producer.enqueueSyncFbCampaigns({
      userId,
      accountId,
      channelId: channel.id,
      providerChannelId: facebookAdAccount.id,
      accessToken: accessToken,
    });

    return { ok: true, channelId: channel.id };
  }
}
