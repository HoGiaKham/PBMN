import { InjectQueue } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import { Queue } from "bullmq";
import { QUEUES } from "src/shared/value-objects/queue.constants";
import { SchedulerJobInfo } from "../../types/scheduler-job-info.type";

/**
 * Use case: Lấy danh sách tất cả repeatable jobs (scheduler) trong queue WORKFLOW
 */
@Injectable()
export class ListSchedulersUseCase {
  constructor(@InjectQueue(QUEUES.WORKFLOW) private readonly queue: Queue) {}

  async execute(): Promise<SchedulerJobInfo[]> {
    return await this.queue.getJobSchedulers();
  }
}
