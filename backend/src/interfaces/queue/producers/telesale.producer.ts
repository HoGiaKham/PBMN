import { InjectQueue } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { Queue } from "bullmq";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";
import { TelesaleTaskJob, TelesaleScheduledActionJob } from "../interfaces/telesale-jobs";

@Injectable()
export class TelesaleProducer {
  private readonly logger = new Logger(TelesaleProducer.name);

  constructor(@InjectQueue(QUEUES.TELESALE) private readonly queue: Queue) {}

  /**
   * Enqueue job để tạo telesale task từ số điện thoại mới
   */
  async enqueueTelesaleTask(payload: TelesaleTaskJob) {
   
    // Tạo job ID unique dựa trên mid và phone numbers
    const jobId = `telesale_task:${payload.metadata.messageId}`;

    return this.queue.add(JOBS.TELESALE_TASK, payload, {
      jobId,
      attempts: 3, // Retry 3 lần nếu fail
      backoff: {
        type: "exponential",
        delay: 5000, // Bắt đầu với 5 giây
      },
    });
  }

  /**
   * Enqueue scheduled action job để tự động chuyển trạng thái sau delay
   * Job ID sẽ theo task_id để dễ dàng cancel khi cần
   */
  async enqueueScheduledAction(
    payload: TelesaleScheduledActionJob,
    delayMs: number,
  ) {
    // Job ID theo task_id để dễ dàng cancel tất cả scheduled actions của task
    const jobId = `telesale_scheduled_action:${payload.taskId}`;

    return this.queue.add(JOBS.TELESALE_SCHEDULED_ACTION, payload, {
      jobId,
      delay: delayMs, // Delay execution sau delayMs milliseconds
      attempts: 1, // Chỉ thử 1 lần (không retry)
      removeOnComplete: true, // Xóa job sau khi complete
      removeOnFail: true, // Xóa job sau khi fail
    });
  }
}
