import { InjectRepository } from "@nestjs/typeorm";
import { Injectable } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { Repository } from "typeorm";
import { QUEUES } from "src/shared/value-objects/queue.constants";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { Workflow } from "../../domain/entities/workflow.entity";

/**
 * Use case: Xóa scheduler
 */
@Injectable()
export class RemoveSchedulerUseCase {
  constructor(
    @InjectQueue(QUEUES.WORKFLOW) private readonly queue: Queue,
    @InjectRepository(Workflow)
    private readonly workflowRepo: Repository<Workflow>,
  ) {}

  async execute(repeatJobKey: string): Promise<HttpResult> {
    try {
      await this.queue.removeJobScheduler(repeatJobKey);
      await this.workflowRepo.update(
        { repeatJobKey },
        { repeatJobKey: undefined },
      );
      return { success: true, message: "Xóa thành công" };
    } catch (error) {
      return { success: false, message: "Xóa thất bại", data: error.message };
    }
  }
}
