import { InjectQueue } from "@nestjs/bullmq";
import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { Queue, QueueEvents } from "bullmq";
import {
  FACEBOOK_QUEUE_EVENTS,
  QUEUE_FACEBOOK_SYNC,
} from "src/common/constants/queue.constants";
import { NotificationService } from "src/domains/notifications/notifications.service";

@Injectable()
export class FacebookQueueEventsBridge
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(FacebookQueueEventsBridge.name);

  constructor(
    @InjectQueue(QUEUE_FACEBOOK_SYNC) private readonly queue: Queue,
    @Inject(FACEBOOK_QUEUE_EVENTS) private readonly queueEvents: QueueEvents,
    private readonly notificationService: NotificationService,
  ) {}

  async onModuleInit() {
    // provider đã waitUntilReady ở factory; dùng luôn
    this.queueEvents.on("progress", async ({ data }) => {
      try {
        const { userId, notification } = data as any;
        if (notification)
          this.notificationService.notifyUser(userId, notification);
      } catch (e: any) {
        this.logger.error(`Progress handler error: ${e.message}`, e.stack);
      }
    });
  }

  async onModuleDestroy() {
    await this.queueEvents.close();
  }
}
