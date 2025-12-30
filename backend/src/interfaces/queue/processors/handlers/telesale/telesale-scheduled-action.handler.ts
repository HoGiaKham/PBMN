import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { CreateFollowUpTelesalesTaskUseCase } from "src/domains/telesales/application/use-cases/create-follow-up-telesales-task.usecase";
import { CreateScheduledActionLogUseCase } from "src/domains/telesales/application/use-cases/create-scheduled-action-log.usecase";
import { DeleteScheduledActionFromMetadataUseCase } from "src/domains/telesales/application/use-cases/delete-scheduled-action-from-metadata.usecase";
import { FindTelesalesTaskActivityByIdUseCase } from "src/domains/telesales/application/use-cases/find-telesales-task-activity-by-id.usecase";
import { FindTelesalesTaskByIdUseCase } from "src/domains/telesales/application/use-cases/find-telesales-task-by-id.usecase";
import { UpdateTelesalesTaskStatusBySchedulerUseCase } from "src/domains/telesales/application/use-cases/update-telesales-task-status-by-scheduler.usecase";
import { ScheduledAction } from "src/domains/telesales/domain/entities/telesales-task-activity.entity";
import { TelesalesTaskEntity } from "src/domains/telesales/domain/entities/telesales-task.entity";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { TelesaleScheduledActionJob } from "src/interfaces/queue/interfaces/telesale-jobs";
import { JOBS } from "src/shared/value-objects/queue.constants";

@Injectable()
export class TelesaleScheduledActionHandler
  implements IJobHandler<TelesaleScheduledActionJob> {
  private readonly logger = new Logger(TelesaleScheduledActionHandler.name);

  readonly key = JOBS.TELESALE_SCHEDULED_ACTION;

  constructor(
    private readonly findTaskByIdUseCase: FindTelesalesTaskByIdUseCase,
    private readonly deleteScheduledActionUseCase: DeleteScheduledActionFromMetadataUseCase,
    private readonly updateTaskStatusBySchedulerUseCase: UpdateTelesalesTaskStatusBySchedulerUseCase,
    private readonly createScheduledActionLogUseCase: CreateScheduledActionLogUseCase,
    private readonly findActivityByIdUseCase: FindTelesalesTaskActivityByIdUseCase,
    private readonly createFollowUpTaskUseCase: CreateFollowUpTelesalesTaskUseCase,
  ) { }

  /**
   * Handler xử lý scheduled action
   * Kiểm tra điều kiện và tự động chuyển trạng thái nếu hợp lệ
   */
  async handle(job: Job<TelesaleScheduledActionJob>) {
    try {
      const {
        taskId,
        activityId,
        actionId,
        fromStatusId,
        userId,
      } = job.data;

      let targetStatusId: string = job.data.targetStatusId;
      if (targetStatusId == '019a9b7f-9bd1-701b-d550-98123f6be6a6') {
        targetStatusId = fromStatusId;
      }

      this.logger.log(`Scheduled action job data: ${JSON.stringify(job.data)}`);
      // 1. Lấy task hiện tại để kiểm tra trạng thái
      let task: TelesalesTaskEntity | undefined;

      try {
        task = await this.findTaskByIdUseCase.execute(taskId);
      } catch (error: any) {
        this.logger.warn(
          `Task ${taskId} not found, skipping scheduled action: ${error.message}`,
        );
        return {
          ok: false,
          error: "Task not found",
        };
      }

      // 2. Lấy activity và kiểm tra scheduled action với đầy đủ điều kiện
      const activity = await this.findActivityByIdUseCase.execute(activityId);
      if (!activity || !activity.metadata?.scheduledActions) {
        this.logger.warn(
          `Activity ${activityId} not found or has no scheduled actions`,
        );
        return {
          ok: false,
          error: "Activity not found or invalid",
        };
      }

      // Tìm scheduled action trong metadata theo actionId
      const scheduledAction = activity.metadata.scheduledActions.find(
        (action: ScheduledAction) => action.id === actionId,
      );

      const allowFollowUpCreation =
        activity.metadata?.isCompleteAction === true;

      // Kiểm tra tất cả điều kiện cùng lúc: actionId, targetStatusId, fromStatusId, isActive
      if (
        !scheduledAction ||
        scheduledAction.isActive === false ||
        !activity.isActive
      ) {
        this.logger.warn(
          `Activity ${activityId} does not satisfy scheduled action conditions: actionId=${actionId}, targetStatusId=${targetStatusId}, fromStatusId=${fromStatusId}`,
        );
        return {
          ok: false,
          error: "Activity does not satisfy scheduled action conditions",
        };
      }

      // 3. Kiểm tra điều kiện requireStatusUnchanged (chỉ áp dụng cho time-based actions)
      if (scheduledAction.type === "time") {
        const timeBasedAction = scheduledAction;
        const requireStatusUnchanged =
          timeBasedAction.conditions?.requireStatusUnchanged !== false; // Mặc định true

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
      }

      // 4. Lấy jobId trước khi update để xóa scheduled action khỏi metadata
      const jobId = job.id?.toString();

      // 5. Xóa scheduled action khỏi schedulerMetadata trước khi chuyển trạng thái
      // (vì sau khi chuyển trạng thái, schedulerMetadata sẽ được reset nếu có scheduled actions mới)
      if (
        jobId &&
        task.schedulerMetadata &&
        task.schedulerMetadata.length > 0
      ) {
        try {
          await this.deleteScheduledActionUseCase.execute(
            taskId,
            jobId,
            actionId,
            activityId,
          );
        } catch (error: any) {
          // Log error nhưng không throw để không ảnh hưởng đến việc chuyển trạng thái
          this.logger.error(
            `Failed to remove scheduled action from metadata for task ${taskId}: ${error.message}`,
            error.stack,
          );
        }
      }

      // 6. Thực thi scheduled action
      // Nếu task đã complete và activity cho phép hành vi complete + scheduler
      // -> Tạo task mới với trạng thái targetStatusId
      if (task.isComplete && allowFollowUpCreation) {
        await this.createFollowUpTaskUseCase.execute({
          sourceTask: task,
          targetStatusId,
        });
      } else {
        // Update statusId = targetStatusId, actionId = null, isPendingInteraction = true
        await this.updateTaskStatusBySchedulerUseCase.execute(
          taskId,
          targetStatusId,
          userId,
        );
      }

      // 7. Ghi log về việc scheduled action đã được thực hiện
      try {
        await this.createScheduledActionLogUseCase.execute(taskId, userId, {
          actionId,
          activityId,
          fromStatusId,
          toStatusId: targetStatusId,
          delayMs:
            scheduledAction.type === "time" ? scheduledAction.delayMs : 0,
          executedAt: new Date().toISOString(),
        });
      } catch (error: any) {
        // Log error nhưng không throw để không ảnh hưởng đến việc chuyển trạng thái
        this.logger.error(
          `Failed to log scheduled action execution for task ${taskId}: ${error.message}`,
          error.stack,
        );
      }

      this.logger.log(
        `Scheduled action executed: Task ${taskId} moved from ${fromStatusId} to ${targetStatusId}`,
      );

      return {
        ok: true,
        result: {
          success: true,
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
