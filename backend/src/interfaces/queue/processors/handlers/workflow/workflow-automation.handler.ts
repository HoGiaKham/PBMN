import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { WorkflowService } from "src/domains/workflow/workflow.service";
import { IJobHandler } from "../../../interfaces/job-handler.interface";
import { WorkflowProducer } from "../../../producers/workflow.producer";

@Injectable()
export class WorkflowAutomationHandler implements IJobHandler<any> {
  private readonly logger = new Logger(WorkflowAutomationHandler.name);
  readonly key = JOBS.WORKFLOW_AUTOMATION;

  constructor(
    private readonly workflowService: WorkflowService,
    private readonly workflowProducer: WorkflowProducer,
  ) {}

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async handle(job: Job<any>) {
    const workflow = await this.workflowService.findOne(4);

    const workflows = [workflow];

    await Promise.all(
      workflows.map((wf) =>
        this.workflowProducer.enqueueTree({ metadata: wf.metadata }),
      ),
    );

    return { ok: true, count: workflows.length };
  }
}
