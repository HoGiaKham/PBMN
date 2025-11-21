import { Injectable, Logger } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { TelesalesTaskEntity } from "../entities/telesales-task.entity";
import { TelesalesTaskActivityEntity, ScheduledAction } from "../entities/telesales-task-activity.entity";
import { TelesalesTaskActivityService } from "../telesales-task-activity.service";
import { ITelesalesTaskRepository } from "../repositories/telesales-task.repository.interface";
import { TelesalesTaskRepositoryToken } from "src/shared/tokens/di.tokens";
import { Inject } from "@nestjs/common";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";

/**
 * Payload cho scheduled action job
 */
export interface ScheduledActionJobPayload {
  taskId: string;
  activityId: string;
  actionId: string; // ID của scheduled action trong metadata
  fromStatusId: string; // Trạng thái khi schedule (để check unchanged)
  targetStatusId: string; // Trạng thái mục tiêu cần chuyển đến
}

/**
 * Service quản lý scheduled actions cho telesales tasks
 * 
 * CÁCH HOẠT ĐỘNG:
 * 1. Khi task chuyển từ status A -> B, service này sẽ:
 *    - Tìm activity A -> B
 *    - Lấy scheduledActions từ metadata
 *    - Với mỗi scheduledAction, tạo delayed job trong BullMQ
 * 
 * 2. Khi delayed job execute (sau delayMs):
 *    - Check xem task.statusId có còn là B không (requireStatusUnchanged)
 *    - Nếu vẫn ở B -> tự động chuyển sang targetStatusId
 *    - Nếu đã thay đổi -> hủy action (không chuyển nữa)
 */
@Injectable()
export class TelesalesTaskSchedulerService {
  private readonly logger = new Logger(TelesalesTaskSchedulerService.name);

  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    private readonly activityService: TelesalesTaskActivityService,
    @InjectQueue(QUEUES.TELESALE)
    private readonly telesaleQueue: Queue,
  ) {}

  /**
   * Schedule các actions tự động khi task chuyển status
   * Được gọi sau khi task.statusId được update
   * 
   * @param task Task đã chuyển status
   * @param fromStatusId Trạng thái trước đó (nullable nếu là initial)
   * @param toStatusId Trạng thái mới
   */
  async scheduleActionsForStatusChange(
    task: TelesalesTaskEntity,
    fromStatusId: string | null,
    toStatusId: string,
  ): Promise<void> {
    try {
      // Tìm activity từ fromStatusId -> toStatusId
      const activities = await this.activityService.findByFromStatusId(
        fromStatusId ?? null,
      );
      const relevantActivity = activities.find(
        (a) => a.toStatusId === toStatusId && a.isActive,
      );

      if (!relevantActivity || !relevantActivity.metadata?.scheduledActions) {
        // Không có scheduled actions -> không cần schedule
        return;
      }

      const scheduledActions = relevantActivity.metadata.scheduledActions.filter(
        (action) => action.isActive !== false,
      );

      if (scheduledActions.length === 0) {
        return;
      }

      this.logger.log(
        `Scheduling ${scheduledActions.length} actions for task ${task.id} (${fromStatusId || 'initial'} -> ${toStatusId})`,
      );

      // Schedule từng action
      for (const action of scheduledActions) {
        await this.scheduleSingleAction(task, relevantActivity, action, toStatusId);
      }
    } catch (error) {
      this.logger.error(
        `Failed to schedule actions for task ${task.id}: ${error.message}`,
        error.stack,
      );
      // Không throw error để không ảnh hưởng đến việc update status chính
    }
  }

  /**
   * Schedule một action cụ thể
   */
  private async scheduleSingleAction(
    task: TelesalesTaskEntity,
    activity: TelesalesTaskActivityEntity,
    action: ScheduledAction,
    currentStatusId: string,
  ): Promise<void> {
    const jobId = `telesale_scheduled_action:${task.id}:${activity.id}:${action.id}`;

    const payload: ScheduledActionJobPayload = {
      taskId: task.id,
      activityId: activity.id,
      actionId: action.id,
      fromStatusId: currentStatusId, // Status hiện tại khi schedule
      targetStatusId: action.targetStatusId,
    };

    // Tạo delayed job trong BullMQ
    // BullMQ sẽ tự động execute job sau delayMs milliseconds
    await this.telesaleQueue.add(
      JOBS.TELESALE_SCHEDULED_ACTION,
      payload,
      {
        jobId,
        delay: action.delayMs, // Delay execution sau delayMs milliseconds
        attempts: 1, // Chỉ thử 1 lần (không retry)
        removeOnComplete: true, // Xóa job sau khi complete
        removeOnFail: true, // Xóa job sau khi fail
      },
    );

    this.logger.debug(
      `Scheduled action ${action.id} for task ${task.id}, will execute after ${action.delayMs}ms (${action.delayMs / 1000}s)`,
    );
  }

  /**
   * Cancel một scheduled action theo jobId
   * Được gọi khi cần cancel một job cụ thể từ schedulerMetadata
   */
  async cancelScheduledActionByJobId(jobId: string): Promise<void> {
    try {
      const job = await this.telesaleQueue.getJob(jobId);
      if (job) {
        await job.remove();
        this.logger.debug(`Cancelled scheduled action job: ${jobId}`);
      } else {
        this.logger.warn(`Job ${jobId} not found, may have already been executed or removed`);
      }
    } catch (error) {
      this.logger.error(
        `Failed to cancel scheduled action job ${jobId}: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Cancel tất cả scheduled actions của một task
   * Được gọi khi task bị xóa hoặc status thay đổi thủ công
   * @deprecated Sử dụng cancelScheduledActionByJobId với jobId từ metadata thay vì method này
   */
  async cancelScheduledActions(taskId: string): Promise<void> {
    try {
      // Tìm tất cả jobs có pattern: telesale_scheduled_action:{taskId}:*
      const jobs = await this.telesaleQueue.getJobs(['delayed', 'waiting']);
      
      const taskJobs = jobs.filter((job) => 
        job.id?.toString().startsWith(`telesale_scheduled_action:${taskId}:`)
      );

      for (const job of taskJobs) {
        await job.remove();
        this.logger.debug(`Cancelled scheduled action job: ${job.id}`);
      }

      if (taskJobs.length > 0) {
        this.logger.log(`Cancelled ${taskJobs.length} scheduled actions for task ${taskId}`);
      }
    } catch (error) {
      this.logger.error(
        `Failed to cancel scheduled actions for task ${taskId}: ${error.message}`,
        error.stack,
      );
    }
  }
}

