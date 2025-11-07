import { InjectQueue } from "@nestjs/bullmq";
import { Injectable, OnModuleInit } from "@nestjs/common";
import { Queue } from "bullmq";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";

@Injectable()
export class WorkflowScheduler implements OnModuleInit {
  constructor(
    @InjectQueue(QUEUES.WORKFLOW) private readonly queue: Queue,
    @InjectQueue(QUEUES.REPORT) private readonly reportQueue: Queue,
  ) { }

  async onModuleInit() {
    const repeatables = await this.queue.getJobSchedulers();
    for (const r of repeatables) {
      if (r.name === JOBS.WORKFLOW_AUTOMATION && !r.pattern) {
        await this.queue.removeJobScheduler(r.key);
      }
    }

    const reports = await this.reportQueue.getJobSchedulers();
    for (const r of reports) {
      if (r.name === JOBS.REPORT_AUTOMATION) {
        await this.reportQueue.removeJobScheduler(r.key);
      }
    }

    await this.queue.add(
      JOBS.WORKFLOW_AUTOMATION,
      { trigger: "auto" },
      {
        repeat: { every: 10 * 60 * 1000 },
        removeOnComplete: true,
        removeOnFail: true,
      },
    );

    await this.reportQueue.add(
      JOBS.REPORT_AUTOMATION,
      { trigger: "auto" },
      {
        repeat: { every: 30 * 60 * 1000 },
        removeOnComplete: true,
        removeOnFail: true,
      },
    );
  }
}
