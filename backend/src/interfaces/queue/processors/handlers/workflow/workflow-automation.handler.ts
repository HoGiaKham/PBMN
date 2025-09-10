import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { WorkflowService } from "src/domains/workflow/workflow.service";
import { IJobHandler } from "../../../interfaces/job-handler.interface";
import { WorkflowProducer } from "../../../producers/workflow.producer";
import { WorkflowLogsService } from "src/domains/workflow-logs/workflow-logs.service";
import { WorkflowAutomationJob } from "src/interfaces/queue/interfaces/workflow-jobs";

@Injectable()
export class WorkflowAutomationHandler implements IJobHandler<any> {
  private readonly logger = new Logger(WorkflowAutomationHandler.name);
  readonly key = JOBS.WORKFLOW_AUTOMATION;

  constructor(
    private readonly workflowService: WorkflowService,
    private readonly workflowProducer: WorkflowProducer,
    private readonly logs: WorkflowLogsService,
  ) {}

  async handle(job: Job<WorkflowAutomationJob>) {
    const { workflows: ids } = job.data;

    const batch = await this.logs.getOrCreateBatch();
    const workflows = await this.workflowService.findAllByRunning(ids);

    const results = await Promise.allSettled(
      workflows.map(async (wf) => {
        const run = await this.logs.startWorkflowRun(
          batch.id,
          wf.name ?? JOBS.WORKFLOW_AUTOMATION,
          {
            triggerJobId: job.id,
            workflowId: wf.id,
          },
        );
        // Đính kèm _ctx cho các handler phía sau
        await this.workflowProducer.enqueueTree({
          metadata: wf.metadata,
          workflowId: wf.id,
          _ctx: { batchId: batch.id, workflowRunId: run.id },
        });

        return { workflowId: wf.id, workflowRunId: run.id };
      }),
    );

    // Thống kê kết quả
    const ok = results
      .filter((r) => r.status === "fulfilled")
      .map((r) => (r as PromiseFulfilledResult<any>).value);
    const fail = results
      .filter((r) => r.status === "rejected")
      .map((r) => r.reason?.message ?? "unknown");

    return {
      ok: true,
      batchId: batch.id,
      enqueued: ok.length,
      failed: fail.length,
      runs: ok,
      errors: fail,
    };
  }
}
