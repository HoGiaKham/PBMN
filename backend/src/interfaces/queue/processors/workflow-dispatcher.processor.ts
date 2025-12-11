import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import {
  MAIN_QUEUE_CONNECTION,
  QUEUES,
} from "src/shared/value-objects/queue.constants";
import { JobRegistry } from "../registry/job-registry.service";

@Injectable()
@Processor(
  { name: QUEUES.WORKFLOW, configKey: MAIN_QUEUE_CONNECTION },
  { concurrency: 50 },
)
export class WorkflowDispatcherProcessor extends WorkerHost {
  private readonly logger = new Logger(WorkflowDispatcherProcessor.name);

  constructor(private readonly registry: JobRegistry) {
    super();
  }

  async process(job: Job): Promise<any> {
    const handler = this.registry.get(job.name);
    if (!handler) {
      this.logger.error(`No handler for job: ${job.name}`);
      throw new Error(`No handler for ${job.name}`);
    }

    return handler.handle(job);
  }
}
