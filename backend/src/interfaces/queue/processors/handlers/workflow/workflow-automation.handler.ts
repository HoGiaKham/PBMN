import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { FindWorkflowsByRunningUseCase } from "src/domains/workflow/application/use-cases/find-workflows-by-running.usecase";
import { IJobHandler } from "../../../interfaces/job-handler.interface";
import { WorkflowProducer } from "../../../producers/workflow.producer";
import { GetOrCreateBatchUseCase } from "src/domains/workflow-logs/application/use-cases/get-or-create-batch.usecase";
import { StartWorkflowRunUseCase } from "src/domains/workflow-logs/application/use-cases/start-workflow-run.usecase";
import { WorkflowAutomationJob } from "src/interfaces/queue/interfaces/workflow-jobs";

@Injectable()
export class WorkflowAutomationHandler implements IJobHandler<any> {
  private readonly logger = new Logger(WorkflowAutomationHandler.name);
  readonly keys = [
    JOBS.WORKFLOW_AUTOMATION,
    JOBS.WORKFLOW_AUTOMATION_SCHEDULER,
  ];

  constructor(
    private readonly findWorkflowsByRunningUseCase: FindWorkflowsByRunningUseCase,
    private readonly workflowProducer: WorkflowProducer,
    private readonly getOrCreateBatchUseCase: GetOrCreateBatchUseCase,
    private readonly startWorkflowRunUseCase: StartWorkflowRunUseCase,
  ) {}

  async handle(job: Job<WorkflowAutomationJob>) {
    const { workflows: rawIds, trigger, scheduleType, time } = job.data;

    const ids = rawIds
      ?.map((value) =>
        typeof value === "string" ? value.trim() : String(value),
      )
      .filter((value) => value.length > 0);

    const batch = await this.getOrCreateBatchUseCase.execute();
    // Lấy danh sách workflows đủ điều kiện chạy (có trong ids hoặc là run_imediately)
    // Nếu ids = undefined => Chỉ lấy những workflow RUN_IMEDIATELY
    // Nếu có ids => Chỉ lấy những workflows thuộc ids đó
    const workflows = await this.findWorkflowsByRunningUseCase.execute({
      trigger,
      ids,
      scheduleType,
      time,
    });

    // this.logger.debug("Debug info:", {
    //   time,
    //   trigger,
    //   scheduleType,
    //   ids,
    //   workflowIds: workflows.map((w) => w.id),
    // });

    // Chuyển từng workflow vào job (cùng 1 queue có concurrency) riêng.
    // Bắt đầu ghi logs về workflow
    // Workflow sẽ chuyển sang workflow-tree.handler xử lý
    const results = await Promise.allSettled(
      workflows.map(async (wf) => {
        const run = await this.startWorkflowRunUseCase.execute(
          batch.id,
          wf.id,
          wf.name,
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
