import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { IJobHandler } from "../../interfaces/job-handler.interface";
import { JOBS } from "src/common/constants/queue.constants";
import { FacebookAdAccountsService } from "src/domains/facebook-ad-accounts/facebook-ad-accounts.service";

@Injectable()
export class WorkflowHandler implements IJobHandler<any> {
  private readonly logger = new Logger(WorkflowHandler.name);

  readonly key = JOBS.WORKFLOW_AUTOMATION;

  constructor(private readonly accountService: FacebookAdAccountsService) {}

  async handle(job: Job<any>) {
    this.logger.log(`${job?.name}: Running workflow cleanup job...`);

    return { ok: true };
  }
}
