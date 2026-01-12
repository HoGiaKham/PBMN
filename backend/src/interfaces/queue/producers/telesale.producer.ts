import { InjectQueue } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { Queue } from "bullmq";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";
import {
  TelesaleTaskJob,
  TelesaleScheduledActionJob,
  TelesaleTaskConversionOrderJob,
  TelesaleTaskUpdateByOrderJob,
} from "../interfaces/telesale-jobs";

@Injectable()
export class TelesaleProducer {
  private readonly logger = new Logger(TelesaleProducer.name);

  constructor(@InjectQueue(QUEUES.TELESALE) private readonly queue: Queue) { }

  /**
   * Enqueue job để tạo telesale task từ số điện thoại mới
   */
  async enqueueTelesaleTask(payload: TelesaleTaskJob) {
    // Tạo job ID unique dựa trên mid và phone numbers
    const jobId = `telesale_task:${payload.metadata.psid || 'unknown'}:${payload.newPhoneNumbers.map(p => p.raw).join('-')}`;

    return this.queue.add(JOBS.TELESALE_TASK, payload, {
      jobId,
      attempts: 3, // Retry 3 lần nếu fail
      delay: 3000, // 3 giây
      backoff: {
        type: "exponential",
        delay: 5000, // Bắt đầu với 5 giây
      },
    });
  }

  /**
   * Enqueue scheduled action job để tự động chuyển trạng thái sau delay
   * Job ID sẽ unique cho mỗi scheduled action để có thể cancel riêng lẻ
   */
  async enqueueScheduledAction(
    payload: TelesaleScheduledActionJob,
    delayMs: number,
  ) {
    // Job ID unique cho mỗi scheduled action: taskId:activityId:actionId
    const jobId = `${JOBS.TELESALE_SCHEDULED_ACTION}:${payload.taskId}:${payload.activityId}:${payload.actionId}`;

    return this.queue.add(JOBS.TELESALE_SCHEDULED_ACTION, payload, {
      jobId,
      delay: delayMs, // Delay execution sau delayMs milliseconds
      attempts: 3, // Chỉ thử 1 lần (không retry)
      removeOnComplete: true, // Xóa job sau khi complete
      removeOnFail: true, // Xóa job sau khi fail
    });
  }

  /**
   * Enqueue conversion order job để gửi conversion event lên Facebook
   */
  async enqueueConversionOrder(payload: TelesaleTaskConversionOrderJob) {
    const jobId = `${JOBS.TELESALE_TASK_CONVERSION_ORDER}:${payload.orderId}`;

    return this.queue.add(JOBS.TELESALE_TASK_CONVERSION_ORDER, payload, {
      jobId,
      attempts: 3,
      removeOnComplete: true,
      removeOnFail: true,
    });
  }

  /**
   * Enqueue update task by order job (using orderId)
   */
  async enqueueUpdateTaskByOrder(payload: TelesaleTaskUpdateByOrderJob) {
    const jobId = `${JOBS.TELESALE_TASK_UPDATE_BY_ORDER}:${payload.orderId}`;

    return this.queue.add(JOBS.TELESALE_TASK_UPDATE_BY_ORDER, payload, {
      jobId,
      attempts: 3,
      removeOnComplete: true,
      removeOnFail: true,
    });
  }
}
