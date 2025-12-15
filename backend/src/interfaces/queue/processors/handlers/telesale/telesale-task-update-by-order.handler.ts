import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Job } from "bullmq";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { TelesaleTaskUpdateByOrderJob } from "src/interfaces/queue/interfaces/telesale-jobs";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { TelesalesTaskEntity } from "src/domains/telesales/domain/entities/telesales-task.entity";
import { Repository } from "typeorm";

@Injectable()
export class TelesaleTaskUpdateByOrderHandler
  implements IJobHandler<TelesaleTaskUpdateByOrderJob>
{
  readonly key = JOBS.TELESALE_TASK_UPDATE_BY_ORDER;

  constructor(
    @InjectRepository(TelesalesTaskEntity)
    private readonly taskRepo: Repository<TelesalesTaskEntity>,
  ) {}

  /**
   * Handler xử lý update task telesale khi có order được tạo/cập nhật
   * @param job - Job chứa taskId
   */
  async handle(job: Job<TelesaleTaskUpdateByOrderJob>) {
    const { orderId } = job.data;
    try {
      // Tìm task theo orderId
      const task = await this.taskRepo.findOne({
        where: { orderId },
      });

      if (!task) {
        return {
          ok: false,
          error: `Task for order ${orderId} not found`,
        };
      }

      // TODO: Xử lý logic update task dựa trên order
      // - Lấy thông tin order từ task (nếu có)
      // - Update metadata, status, hoặc các thông tin khác của task

      return {
        ok: true,
        result: {
          success: true,
          orderId,
        },
      };
    } catch (error: any) {
      return {
        ok: false,
        error: error.message,
        metadata: {
          errorStack: error.stack,
          orderId,
        },
      };
    }
  }
}

