import { InjectQueue } from "@nestjs/bullmq";
import { Injectable, OnModuleInit } from "@nestjs/common";
import { Queue } from "bullmq";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";

@Injectable()
export class WorkflowScheduler implements OnModuleInit {
  constructor(@InjectQueue(QUEUES.WORKFLOW) private readonly queue: Queue) {}

  async onModuleInit() {
    const repeatables = await this.queue.getJobSchedulers();
    for (const r of repeatables) {
      // console.debug(
      //   `[WorkflowScheduler] Listing repeatable job: name=${r.name}, every=${r.every}, key=${r.key}, pattern=${r.pattern}, pattern=${r.template}}`,
      // );
      if (r.name === JOBS.WORKFLOW_AUTOMATION && !r.pattern) {
        console.debug(
          `[WorkflowScheduler] Removing repeatable job: name=${r.name}, every=${r.every}, key=${r.key}, pattern=${r.pattern}`,
        );
        await this.queue.removeJobScheduler(r.key);
      }
    }

    const resp1 = await this.queue.add(
      JOBS.WORKFLOW_AUTOMATION,
      { trigger: "auto" },
      {
        jobId: `${JOBS.WORKFLOW_AUTOMATION}:1`,
        repeat: { every: 10 * 60 * 1000 },
        // repeat: { every: 10 * 1000 },
        removeOnComplete: true,
        removeOnFail: true,
      },
    );
    console.log("resp1", resp1.id);

    // const resp2 = await this.queue.add(
    //   JOBS.WORKFLOW_AUTOMATION,
    //   { trigger: "scheduler", workflows: [41], scheduleType: "DAILY" },
    //   {
    //     jobId: `${JOBS.WORKFLOW_AUTOMATION}:2`,
    //     // repeat: { every: 10 * 60 * 1000 },
    //     repeat: { every: 10 * 1000 },
    //     removeOnComplete: true,
    //     removeOnFail: true,
    //   },
    // );
    // console.log("resp2", resp2.id);
  }
}
