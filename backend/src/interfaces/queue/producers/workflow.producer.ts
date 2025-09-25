import { InjectQueue } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import { Queue } from "bullmq";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";
import {
  WorkflowActionJob,
  WorkflowActionProcessJob,
  WorkflowAutomationJob,
  WorkflowFacebookJob,
  WorkflowTreeJob,
  WorkflowValidateJob,
} from "../interfaces/workflow-jobs";

@Injectable()
export class WorkflowProducer {
  constructor(@InjectQueue(QUEUES.WORKFLOW) private readonly queue: Queue) {}

  async enqueueAutomationRepeatable(payload: WorkflowAutomationJob) {
    const { workflows, scheduleType, time } = payload;
    if (!workflows?.length || !time) return;

    const workflowId = workflows[0];
    const jobId = `${JOBS.WORKFLOW_AUTOMATION}:${scheduleType}:${workflowId}`;

    // time ở frontend đã build sẵn cron pattern (vd: "30 9 * * *")
    const isCron =
      typeof time === "string" && time.trim().split(/\s+/).length === 5;

    return this.queue.add(JOBS.WORKFLOW_AUTOMATION, payload, {
      repeat: {
        pattern: isCron ? time : undefined,
        tz: "Asia/Ho_Chi_Minh",
      },
      jobId,
      removeOnComplete: true,
      removeOnFail: true,
    });
  }

  async removeRepeatableJob(jobId: string) {
    // const job = await this.queue.getJobScheduler(jobId);

    // if (job?.id) {
    await this.queue.removeJobScheduler(jobId);
    // }
  }

  async enqueueAutomation(payload: WorkflowAutomationJob) {
    return this.queue.add(JOBS.WORKFLOW_AUTOMATION, {
      ...payload,
    });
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

  async enqueueActionProcessor(payload: WorkflowActionProcessJob) {
    return this.queue.add(JOBS.WORKFLOW_ACTION_PROCESSOR, payload, {
      jobId: `${JOBS.WORKFLOW_ACTION_PROCESSOR}:${payload.workflowId}:${payload.providerChannelId}:${payload.currentNodeId}`,
    });
  }

  async enqueueTree(payload: WorkflowTreeJob) {
    return this.queue.add(JOBS.WORKFLOW_TREE, payload, {
      jobId: `${JOBS.WORKFLOW_TREE}:${payload.workflowId}:tree`,
    });
  }
}
