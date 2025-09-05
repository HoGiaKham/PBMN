import { Injectable, OnModuleInit } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { QUEUE_WORKFLOW, JOBS } from "src/common/constants/queue.constants";

@Injectable()
export class WorkflowScheduler implements OnModuleInit {
  constructor(@InjectQueue(QUEUE_WORKFLOW) private readonly queue: Queue) {}

  async onModuleInit() {
    await this.queue.add(
      JOBS.WORKFLOW_AUTOMATION,
      { trigger: "auto" },
      {
        // repeat: { every: 10 * 60 * 1000 }, // 10 phút
        repeat: { every: 10 * 1000 },
        removeOnComplete: true,
        removeOnFail: true,
      },
    );
  }
}
