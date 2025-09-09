import { InjectQueue } from "@nestjs/bullmq";
import { Injectable, OnModuleInit } from "@nestjs/common";
import { Queue } from "bullmq";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";

@Injectable()
export class WorkflowScheduler implements OnModuleInit {
  constructor(@InjectQueue(QUEUES.WORKFLOW) private readonly queue: Queue) {}

  async onModuleInit() {
    const repeatables = await this.queue.getRepeatableJobs();
    for (const r of repeatables) {
      if (r.name === JOBS.WORKFLOW_AUTOMATION) {
        console.debug(
          `[WorkflowScheduler] Removing repeatable job: name=${r.name}, every=${r.every}, key=${r.key}`,
        );
        await this.queue.removeJobScheduler(r.key);
      }
    }

    await this.queue.add(
      JOBS.WORKFLOW_AUTOMATION,
      { trigger: "auto" },
      {
        repeat: { every: 100 * 60 * 1000 }, // 10 phút
        // repeat: { every: 60 * 1000 },
        removeOnComplete: true,
        removeOnFail: true,
      },
    );
  }
}
