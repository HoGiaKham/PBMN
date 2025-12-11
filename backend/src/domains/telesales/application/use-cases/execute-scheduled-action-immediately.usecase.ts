import { Injectable, Logger, NotFoundException, Inject } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { QUEUES } from "src/shared/value-objects/queue.constants";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import {
  TelesalesTaskRepositoryToken,
  TelesalesTaskLogRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { ITelesalesTaskLogRepository } from "../../domain/repositories/telesales-task-log.repository.interface";
import { TelesalesActivityType } from "src/shared/enums/telesales.enums";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { FindTelesalesTaskByIdUseCase } from "./find-telesales-task-by-id.usecase";
import { FindTelesalesTaskActivityByIdUseCase } from "./find-telesales-task-activity-by-id.usecase";
import { DeleteScheduledActionFromMetadataUseCase } from "./delete-scheduled-action-from-metadata.usecase";
import { UpdateTelesalesTaskStatusBySchedulerUseCase } from "./update-telesales-task-status-by-scheduler.usecase";
import { CreateScheduledActionLogUseCase } from "./create-scheduled-action-log.usecase";
import { CreateFollowUpTelesalesTaskUseCase } from "./create-follow-up-telesales-task.usecase";
import { ExecuteScheduledActionImmediatelyDto } from "../dto/execute-scheduled-action-immediately.dto";
import { ScheduledActionMetadata } from "../../domain/entities/telesales-task.entity";
import { TelesaleScheduledActionJob } from "src/interfaces/queue/interfaces/telesale-jobs";
import {
  TelesalesTaskLogMessage,
  formatLogMessage,
} from "../../constants/telesales-task-log-messages.constants";
import { TimeBasedScheduledAction } from "../../domain/entities/telesales-task-activity.entity";

@Injectable()
export class ExecuteScheduledActionImmediatelyUseCase {
  private readonly logger = new Logger(
    ExecuteScheduledActionImmediatelyUseCase.name,
  );

  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    @Inject(TelesalesTaskLogRepositoryToken)
    private readonly logRepository: ITelesalesTaskLogRepository,
    @InjectQueue(QUEUES.TELESALE)
    private readonly telesaleQueue: Queue,
    private readonly findTaskByIdUseCase: FindTelesalesTaskByIdUseCase,
    private readonly findActivityByIdUseCase: FindTelesalesTaskActivityByIdUseCase,
    private readonly deleteScheduledActionUseCase: DeleteScheduledActionFromMetadataUseCase,
    private readonly updateTaskStatusBySchedulerUseCase: UpdateTelesalesTaskStatusBySchedulerUseCase,
    private readonly createScheduledActionLogUseCase: CreateScheduledActionLogUseCase,
    private readonly createFollowUpTaskUseCase: CreateFollowUpTelesalesTaskUseCase,
  ) {}

  /**
   * Execute use case: Thực thi scheduled action ngay lập tức
   * Logic tương tự handler nhưng được gọi trực tiếp từ API
   */
  async execute(
    dto: ExecuteScheduledActionImmediatelyDto,
    userId: string,
  ): Promise<TelesalesTaskEntity> {
    const { taskId, jobId } = dto;

    // 1. Lấy job từ BullMQ để lấy thông tin và xác nhận job tồn tại
    const job = await this.telesaleQueue.getJob(jobId);
    if (!job) {
      throw new NotFoundException(
        `Scheduled action job with id ${jobId} not found`,
      );
    }

    const jobData = job.data as TelesaleScheduledActionJob;
    // Xác nhận taskId trong job data khớp với taskId trong DTO
    if (jobData.taskId !== taskId) {
      throw new NotFoundException(
        `Job ${jobId} does not belong to task ${taskId}`,
      );
    }

    const activityId = jobData.activityId;
    const actionId = jobData.actionId;
    const fromStatusId = jobData.fromStatusId;
    const targetStatusId = jobData.targetStatusId;

    // 2. Lấy task hiện tại để kiểm tra trạng thái
    const task = await this.findTaskByIdUseCase.execute(taskId);
    if (!task) {
      throw new NotFoundException(`Task with id ${taskId} not found`);
    }

    // 3. Tìm scheduled action trong schedulerMetadata
    const scheduledAction = task.schedulerMetadata?.find(
      (meta: ScheduledActionMetadata) => meta.jobId === jobId,
    );

    if (!scheduledAction) {
      throw new NotFoundException(
        `Scheduled action with jobId ${jobId} not found in task metadata`,
      );
    }

    // 4. Lấy activity và kiểm tra scheduled action với đầy đủ điều kiện
    const activity = await this.findActivityByIdUseCase.execute(activityId);
    if (!activity || !activity.metadata?.scheduledActions) {
      throw new NotFoundException(
        `Activity ${activityId} not found or has no scheduled actions`,
      );
    }

    // Tìm scheduled action trong metadata theo actionId
    const scheduledActionConfig = activity.metadata.scheduledActions.find(
      (action: any) => action.id === actionId,
    );

    const allowFollowUpCreation = activity.metadata?.isCompleteAction === true;

    // Kiểm tra tất cả điều kiện cùng lúc: actionId, targetStatusId, fromStatusId, isActive
    if (
      !scheduledActionConfig ||
      scheduledActionConfig.isActive === false ||
      !activity.isActive
    ) {
      throw new NotFoundException(
        `Activity ${activityId} does not satisfy scheduled action conditions`,
      );
    }

    // 5. Kiểm tra điều kiện requireStatusUnchanged (chỉ áp dụng cho time-based actions)
    if (scheduledActionConfig.type === "time") {
      const timeBasedAction = scheduledActionConfig as TimeBasedScheduledAction;
      const requireStatusUnchanged =
        timeBasedAction.conditions?.requireStatusUnchanged !== false; // Mặc định true

      if (requireStatusUnchanged) {
        // Kiểm tra xem task có còn ở trạng thái fromStatusId không
        if (task.statusId !== fromStatusId) {
          throw new Error(
            `Task status changed from ${fromStatusId} to ${task.statusId}, cannot execute scheduled action`,
          );
        }
      }
    }

    // 6. Xóa job khỏi BullMQ trước
    try {
      await job.remove();
      this.logger.debug(`Removed scheduled action job: ${jobId}`);
    } catch (error: any) {
      // Log error nhưng không throw để không ảnh hưởng đến việc thực thi action
      this.logger.warn(
        `Failed to remove scheduled action job ${jobId}: ${error.message}`,
      );
    }

    // 7. Xóa scheduled action khỏi schedulerMetadata
    try {
      await this.deleteScheduledActionUseCase.execute(
        taskId,
        jobId,
        actionId,
        activityId,
      );
    } catch (error: any) {
      // Log error nhưng không throw để không ảnh hưởng đến việc thực thi action
      this.logger.error(
        `Failed to remove scheduled action from metadata for task ${taskId}: ${error.message}`,
        error.stack,
      );
    }

    // 8. Thực thi scheduled action
    let updatedTaskId: string;

    // Nếu task đã complete và activity cho phép hành vi complete + scheduler
    // -> Tạo task mới với trạng thái targetStatusId
    if (task.isComplete && allowFollowUpCreation) {
      const newTask = await this.createFollowUpTaskUseCase.execute({
        sourceTask: task,
        targetStatusId,
        initiatedBy: userId,
      });
      updatedTaskId = newTask.id;
    } else {
      // Update statusId = targetStatusId, actionId = null, isPendingInteraction = true
      const updatedTask = await this.updateTaskStatusBySchedulerUseCase.execute(
        taskId,
        targetStatusId,
        userId,
      );
      updatedTaskId = updatedTask.id;
    }

    // 9. Load lại task với đầy đủ relations để trả về
    const updatedTask = await this.findTaskByIdUseCase.execute(updatedTaskId);
    if (!updatedTask) {
      throw new NotFoundException(
        `Task with id ${updatedTaskId} not found after update`,
      );
    }

    const responseTask =
      taskId === updatedTaskId
        ? updatedTask
        : await this.findTaskByIdUseCase.execute(taskId);

    // 10. Ghi log về việc scheduled action đã được thực thi ngay lập tức bởi user
    try {
      // Lấy thông tin status để hiển thị trong log
      const fromStatusLabel =
        task.status?.label || fromStatusId || "chưa có trạng thái";
      const updatedTaskForLog =
        await this.findTaskByIdUseCase.execute(updatedTaskId);
      const toStatusLabel =
        updatedTaskForLog?.status?.label || targetStatusId || "không xác định";

      await this.logRepository.create({
        taskId,
        activityType: TelesalesActivityType.STATUS_TRANSITION,
        userId,
        fromStatusId,
        toStatusId: targetStatusId,
        description: formatLogMessage(
          TelesalesTaskLogMessage.SCHEDULED_ACTION_EXECUTED_DETAIL,
          {
            actionId,
            fromStatus: fromStatusLabel,
            toStatus: toStatusLabel,
          },
        ),
        isScheduler: false, // Được thực thi bởi user, không phải scheduler tự động
        metadata: {
          executedImmediately: true,
          originalScheduledAction: {
            actionId,
            activityId,
            delayMs: scheduledAction.delayMs,
          },
        },
      });
    } catch (error: any) {
      // Log error nhưng không throw để không ảnh hưởng đến việc chuyển trạng thái
      this.logger.error(
        `Failed to log scheduled action execution for task ${taskId}: ${error.message}`,
        error.stack,
      );
    }

    this.logger.log(
      `Scheduled action executed immediately: Task ${taskId} moved from ${fromStatusId} to ${targetStatusId}`,
    );

    return responseTask;
  }
}
