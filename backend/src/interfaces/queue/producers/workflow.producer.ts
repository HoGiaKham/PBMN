import { InjectQueue } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import { Queue } from "bullmq";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";
import {
  WorkflowActionJob,
  WorkflowFacebookJob,
  WorkflowTreeJob,
  WorkflowValidateJob,
} from "../interfaces/workflow-jobs";

@Injectable()
export class WorkflowProducer {
  constructor(@InjectQueue(QUEUES.WORKFLOW) private readonly queue: Queue) {}

  async enqueueAutomation() {
    return this.queue.add(JOBS.WORKFLOW_AUTOMATION, { trigger: "default" });
  }

  async enqueueFacebook(payload: WorkflowFacebookJob) {
    return this.queue.add(JOBS.WORKFLOW_FACEBOOK, payload, {
      jobId: `${JOBS.WORKFLOW_FACEBOOK}:${payload.workflowId}:${payload.providerChannelId}`,
    });
  }

  async enqueueValidate(payload: WorkflowValidateJob) {
    return this.queue.add(JOBS.WORKFLOW_VALIDATE, payload, {
      jobId: `${JOBS.WORKFLOW_VALIDATE}:${payload.workflowId}:${payload.providerChannelId}:${payload.ad?.id ?? "unknown"}`,
    });
  }

  async enqueueAction(payload: WorkflowActionJob) {
    return this.queue.add(JOBS.WORKFLOW_ACTION, payload, {
      jobId: `${JOBS.WORKFLOW_ACTION}:${payload.workflowId}:${payload.providerChannelId}`,
    });
  }

  async enqueueTree(payload: WorkflowTreeJob) {
    return this.queue.add(JOBS.WORKFLOW_TREE, payload, {
      jobId: `${JOBS.WORKFLOW_TREE}:${payload.workflowId}`,
    });
  }
}
