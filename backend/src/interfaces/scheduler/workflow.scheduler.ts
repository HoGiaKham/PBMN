import { InjectQueue } from "@nestjs/bullmq";
import { Injectable, OnModuleInit } from "@nestjs/common";
import { Queue } from "bullmq";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";

@Injectable()
export class WorkflowScheduler implements OnModuleInit {
  constructor(@InjectQueue(QUEUES.WORKFLOW) private readonly queue: Queue) {}

  async onModuleInit() {
    await this.queue.add(
      JOBS.WORKFLOW_AUTOMATION,
      { trigger: "auto" },
      {
        // delay: 60 * 1000,
        repeat: { every: 30 * 60 * 1000 }, // 10 phút
        // repeat: { every: 60 * 1000 },
        removeOnComplete: true,
        removeOnFail: true,
      },
    );
  }
}
