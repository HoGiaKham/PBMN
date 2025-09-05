import { Injectable } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { QUEUE_WORKFLOW, JOBS } from "src/common/constants/queue.constants";

@Injectable()
export class WorkflowProducer {
  constructor(@InjectQueue(QUEUE_WORKFLOW) private readonly queue: Queue) {}

  async enqueueAutomation(payload: any) {
    return this.queue.add(JOBS.WORKFLOW_AUTOMATION, payload);
  }

  async enqueueDaily(payload: any) {
    return this.queue.add(JOBS.WORKFLOW_TRIGGER, payload);
  }
}
