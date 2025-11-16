import { InjectQueue } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { Queue } from "bullmq";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";
import { TelesaleTaskJob } from "../interfaces/telesale-jobs";

@Injectable()
export class TelesaleProducer {
  private readonly logger = new Logger(TelesaleProducer.name);

  constructor(
    @InjectQueue(QUEUES.TELESALE) private readonly queue: Queue,
  ) {}

  /**
   * Enqueue job để tạo telesale task từ số điện thoại mới
   */
  async enqueueTelesaleTask(payload: TelesaleTaskJob) {
    this.logger.debug(
      `enqueueTelesaleTask - mid=${payload.mid}, phoneNumbers=${payload.phoneNumbers.join(", ")}`,
    );

    // Tạo job ID unique dựa trên mid và phone numbers
    const jobId = `telesale_task:${payload.mid}`;

    return this.queue.add(JOBS.TELESALE_TASK, payload, {
      jobId,
      attempts: 3, // Retry 3 lần nếu fail
      backoff: {
        type: "exponential",
        delay: 5000, // Bắt đầu với 5 giây
      },
    });
  }
}

