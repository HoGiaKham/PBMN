import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { TelesaleScheduledActionJob } from "src/interfaces/queue/interfaces/telesale-jobs";
import { TelesalesService } from "src/domains/telesales/telesales.service";
import { ITelesalesTaskActivityRepository } from "src/domains/telesales/repositories/telesales-task-activity.repository.interface";
import { TelesalesTaskActivityRepositoryToken } from "src/shared/tokens/di.tokens";
import { Inject } from "@nestjs/common";
import { ScheduledAction } from "src/domains/telesales/entities/telesales-task-activity.entity";

@Injectable()
export class TelesaleScheduledActionHandler
  implements IJobHandler<TelesaleScheduledActionJob>
{
  private readonly logger = new Logger(TelesaleScheduledActionHandler.name);

  readonly key = JOBS.TELESALE_SCHEDULED_ACTION;

  constructor(
    private readonly telesalesService: TelesalesService,
    @Inject(TelesalesTaskActivityRepositoryToken)
    private readonly activityRepository: ITelesalesTaskActivityRepository,
  ) {}

  /**
   * Handler xử lý scheduled action
   * Kiểm tra điều kiện và tự động chuyển trạng thái nếu hợp lệ
   */
  async handle(job: Job<TelesaleScheduledActionJob>) {
    try {
      const { taskId, activityId, actionId, fromStatusId, targetStatusId } =
        job.data;

      // 1. Lấy task hiện tại để kiểm tra trạng thái
      let task;
      try {
        task = await this.telesalesService.findTaskById(taskId);
      } catch (error: any) {
        this.logger.warn(
          `Task ${taskId} not found, skipping scheduled action: ${error.message}`,
        );
        return {
          ok: false,
          error: "Task not found",
        };
      }

      // 2. Lấy activity để kiểm tra scheduled action
      const activity = await this.activityRepository.findById(activityId);
      if (!activity || !activity.metadata?.scheduledActions) {
        this.logger.warn(
          `Activity ${activityId} not found or has no scheduled actions`,
        );
        return {
          ok: false,
          error: "Activity not found or invalid",
        };
      }

      // 3. Tìm scheduled action trong metadata
      const scheduledAction = activity.metadata.scheduledActions.find(
        (action: ScheduledAction) => action.id === actionId,
      );

      if (!scheduledAction || scheduledAction.isActive === false) {
        this.logger.warn(
          `Scheduled action ${actionId} not found or inactive`,
        );
        return {
          ok: false,
          error: "Scheduled action not found or inactive",
        };
      }

      // 4. Kiểm tra điều kiện requireStatusUnchanged (nếu có)
      const requireStatusUnchanged =
        scheduledAction.conditions?.requireStatusUnchanged !== false; // Mặc định true

      if (requireStatusUnchanged) {
        // Kiểm tra xem task có còn ở trạng thái fromStatusId không
        // fromStatusId là trạng thái khi schedule (sau khi chuyển từ A -> B, fromStatusId = B)
        if (task.statusId !== fromStatusId) {
          this.logger.log(
            `Task ${taskId} status changed from ${fromStatusId} to ${task.statusId}, skipping scheduled action`,
          );
          return {
            ok: true,
            result: {
              success: false,
              reason: "Status changed, action cancelled",
            },
          };
        }
      }

      // 5. Tìm activity để chuyển từ fromStatusId -> targetStatusId
      const activities = await this.activityRepository.findByFromStatusId(
        fromStatusId,
      );
      const targetActivity = activities.find(
        (a) => a.toStatusId === targetStatusId && a.isActive === true,
      );

      if (!targetActivity) {
        this.logger.warn(
          `No active activity found from ${fromStatusId} to ${targetStatusId}`,
        );
        return {
          ok: false,
          error: "Target activity not found",
        };
      }

      // 6. Tự động chuyển trạng thái (dùng system user)
      const systemUserId = "system"; // Hoặc lấy từ config
      const updatedTask = await this.telesalesService.updateTaskStatus(
        taskId,
        {
          activityId: targetActivity.id,
          description: `Tự động chuyển trạng thái sau ${scheduledAction.delayMs / 1000}s`,
        },
        systemUserId,
      );

      this.logger.log(
        `Scheduled action executed: Task ${taskId} moved from ${fromStatusId} to ${targetStatusId}`,
      );

      return {
        ok: true,
        result: {
          success: true,
          taskId: updatedTask.id,
          fromStatusId,
          toStatusId: targetStatusId,
        },
      };
    } catch (error: any) {
      this.logger.error(
        `Scheduled action job error - ${error.message}`,
        error.stack,
      );
      return {
        ok: false,
        error: error.message,
        metadata: {
          errorStack: error.stack,
        },
      };
    }
  }
}

