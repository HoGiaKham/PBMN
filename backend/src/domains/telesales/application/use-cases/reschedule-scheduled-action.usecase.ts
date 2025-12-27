import { InjectQueue } from "@nestjs/bullmq";
import { Inject, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { Queue } from "bullmq";
import { TelesaleProducer } from "src/interfaces/queue/producers/telesale.producer";
import { TelesaleScheduledActionJob } from "src/interfaces/queue/interfaces/telesale-jobs";
import {
  TelesalesTaskRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { QUEUES } from "src/shared/value-objects/queue.constants";
import {
  ScheduledActionMetadata,
  TelesalesTaskEntity,
} from "../../domain/entities/telesales-task.entity";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import { RescheduleScheduledActionDto } from "../dto/reschedule-scheduled-action.dto";
import { FindTelesalesTaskByIdUseCase } from "./find-telesales-task-by-id.usecase";

@Injectable()
export class RescheduleScheduledActionUseCase {
  private readonly logger = new Logger(RescheduleScheduledActionUseCase.name);

  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    @InjectQueue(QUEUES.TELESALE)
    private readonly telesaleQueue: Queue,
    private readonly telesaleProducer: TelesaleProducer,
    private readonly findTaskByIdUseCase: FindTelesalesTaskByIdUseCase,
  ) {}

  /**
   * Execute use case: Reschedule scheduled action với delay mới
   * - Cancel job cũ trong BullMQ
   * - Tạo job mới với delay mới
   * - Cập nhật schedulerMetadata với time và delayMs mới
   */
  async execute(
    taskId: string,
    dto: RescheduleScheduledActionDto,
  ): Promise<TelesalesTaskEntity> {
    const { jobId, delayMs } = dto;

    // 1. Lấy task hiện tại
    const task = await this.findTaskByIdUseCase.execute(taskId);
    if (!task) {
      throw new NotFoundException(`Task with id ${taskId} not found`);
    }

    // 2. Tìm scheduled action trong schedulerMetadata
    const scheduledAction = task.schedulerMetadata?.find(
      (meta: ScheduledActionMetadata) => meta.jobId === jobId,
    );

    if (!scheduledAction) {
      throw new NotFoundException(
        `Scheduled action with jobId ${jobId} not found in task metadata`,
      );
    }

    // 3. Chỉ reschedule time-based actions (order_status actions không có jobId)
    if (scheduledAction.actionType !== "time" || !scheduledAction.jobId) {
      throw new NotFoundException(
        `Scheduled action with jobId ${jobId} is not a time-based action or has no jobId`,
      );
    }

    // 4. Lấy job cũ từ BullMQ và xác nhận job tồn tại
    const oldJob = await this.telesaleQueue.getJob(jobId);
    if (!oldJob) {
      // Job có thể đã được execute hoặc removed, nhưng vẫn cần reschedule
      this.logger.warn(
        `Job ${jobId} not found in queue, but proceeding with reschedule`,
      );
    } else {
      const oldJobData = oldJob.data as TelesaleScheduledActionJob;
      // Xác nhận taskId trong job data khớp với taskId
      if (oldJobData.taskId !== taskId) {
        throw new NotFoundException(
          `Job ${jobId} does not belong to task ${taskId}`,
        );
      }

      // 5. Cancel job cũ trước khi tạo job mới (quan trọng để tránh duplicate)
      try {
        await oldJob.remove();
        this.logger.debug(`Cancelled old scheduled action job: ${jobId}`);
      } catch (error: any) {
        // Log error nhưng không throw để tiếp tục tạo job mới
        this.logger.warn(
          `Failed to cancel old job ${jobId}: ${error.message}. Proceeding with reschedule.`,
        );
      }
    }

    // 6. Lấy thông tin từ scheduled action metadata để tạo job mới
    const activityId = scheduledAction.activityId;
    const actionId = scheduledAction.actionId;
    const fromStatusId = scheduledAction.fromStatusId;
    const targetStatusId = scheduledAction.targetStatusId;

    // 7. Tạo job mới với delay mới
    const currentTime = new Date();
    const newScheduledTime = new Date(currentTime.getTime() + delayMs);

    try {
      // Tạo job mới với delay mới
      // TelesaleProducer sẽ tự động tạo jobId theo pattern: TELESALE_SCHEDULED_ACTION:taskId:activityId:actionId
      // Nếu jobId pattern giống nhau, BullMQ sẽ tự động replace job cũ
      // Nhưng để chắc chắn, chúng ta đã cancel job cũ ở bước trên
      const newJob = await this.telesaleProducer.enqueueScheduledAction(
        {
          taskId: taskId,
          activityId: activityId,
          actionId: actionId,
          fromStatusId: fromStatusId,
          targetStatusId: targetStatusId,
          userId: undefined, // Reschedule không có userId
        },
        delayMs,
      );

      // Lấy jobId thực tế từ job object
      // BullMQ sẽ tự động tạo jobId theo pattern trong TelesaleProducer
      // Pattern: TELESALE_SCHEDULED_ACTION:taskId:activityId:actionId
      // Vì pattern giống nhau, jobId mới sẽ giống jobId cũ
      const actualNewJobId = newJob.id?.toString() || jobId;

      // 8. Cập nhật schedulerMetadata: cập nhật scheduled action với time và delayMs mới
      // jobId có thể giữ nguyên vì pattern giống nhau, hoặc cập nhật nếu BullMQ trả về jobId mới
      const updatedSchedulerMetadata: ScheduledActionMetadata[] =
        (task.schedulerMetadata || []).map((meta) => {
          if (meta.jobId === jobId) {
            // Cập nhật scheduled action với time mới và delayMs mới
            return {
              ...meta,
              jobId: actualNewJobId,
              time: newScheduledTime.toISOString(),
              delayMs: delayMs,
            };
          }
          return meta;
        });

      // 9. Cập nhật task với schedulerMetadata mới
      const updatedTask = await this.taskRepository.update(taskId, {
        schedulerMetadata: updatedSchedulerMetadata,
      });

      this.logger.log(
        `Rescheduled action ${actionId} for task ${taskId}: old job ${jobId} -> new job ${actualNewJobId}, delay: ${delayMs}ms`,
      );

      return updatedTask;
    } catch (error: any) {
      this.logger.error(
        `Failed to reschedule action ${actionId} for task ${taskId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}

