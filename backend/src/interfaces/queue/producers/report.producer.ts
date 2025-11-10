import { InjectQueue } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import { Queue } from "bullmq";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";
import { DefaultJob } from "../interfaces/default-job";

@Injectable()
export class ReportProducer {
  constructor(@InjectQueue(QUEUES.REPORT) private readonly queue: Queue) { }

  async enqueueReportAutomation(payload: DefaultJob) {
    return await this.queue.add(JOBS.REPORT_AUTOMATION, payload,
      {
        jobId: `${JOBS.REPORT_AUTOMATION}:${payload.trigger}`,
        removeOnComplete: true,
        removeOnFail: true,
      },
    );
  }
}
