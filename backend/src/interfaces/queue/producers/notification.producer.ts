import { InjectQueue } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import { Queue } from "bullmq";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";
import { NotificationByPermissionJob } from "../interfaces/notification-jobs";

@Injectable()
export class NotificationProducer {
  constructor(
    @InjectQueue(QUEUES.NOTIFICATION) private readonly queue: Queue,
  ) {}

  async enqueueNotificationByPermission(
    payload: NotificationByPermissionJob,
  ) {
    return this.queue.add(JOBS.NOTIFICATION_BY_PERMISSION, payload, {
      jobId: `${JOBS.NOTIFICATION_BY_PERMISSION}:${payload.permission}:${Date.now()}`,
      removeOnComplete: true,
      removeOnFail: true,
    });
  }
}

