import { InjectQueue } from "@nestjs/bullmq";
import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Queue } from "bullmq";
import { TelesaleProducer } from "src/interfaces/queue/producers/telesale.producer";
import { TelesalesActivityType } from "src/shared/enums/telesales.enums";
import {
  TelesalesTaskLogMessage,
  formatLogMessage,
} from "../shared/constants/telesales-task-log-messages.constants";
import {
  TelesalesTaskActivityRepositoryToken,
  TelesalesTaskLogRepositoryToken,
  TelesalesTaskRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { QUEUES } from "src/shared/value-objects/queue.constants";
import { Repository } from "typeorm";
import { ScheduledAction } from "../../domain/entities/telesales-task-activity.entity";
import { TelesalesTaskStatusEntity } from "../../domain/entities/telesales-task-status.entity";
import {
  ScheduledActionMetadata,
  TelesalesTaskEntity,
} from "../../domain/entities/telesales-task.entity";
import { ITelesalesTaskActivityRepository } from "../../domain/repositories/telesales-task-activity.repository.interface";
import { ITelesalesTaskLogRepository } from "../../domain/repositories/telesales-task-log.repository.interface";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import { UpdateTaskStatusDto } from "../dto/update-task-status.dto";

@Injectable()
export class UpdateTelesalesTaskStatusUseCase {
  private readonly logger = new Logger(UpdateTelesalesTaskStatusUseCase.name);

  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    @Inject(TelesalesTaskActivityRepositoryToken)
    private readonly activityRepository: ITelesalesTaskActivityRepository,
    @Inject(TelesalesTaskLogRepositoryToken)
    private readonly logRepository: ITelesalesTaskLogRepository,
    @InjectRepository(TelesalesTaskStatusEntity)
    private readonly statusRepository: Repository<TelesalesTaskStatusEntity>,
    private readonly telesaleProducer: TelesaleProducer,
    @InjectQueue(QUEUES.TELESALE)
    private readonly telesaleQueue: Queue,
  ) {}

  /**
   * Execute use case: Cập nhật trạng thái task (workflow)
   */
  async execute(
    id: string,
    dto: UpdateTaskStatusDto,
    userId?: string,
    isSchedule?: boolean,
  ): Promise<TelesalesTaskEntity> {
    return this.updateTaskStatus(id, dto, userId, isSchedule);
  }

  /**
   * Cập nhật trạng thái task (workflow)
   */
  async updateTaskStatus(
    id: string,
    dto: UpdateTaskStatusDto,
    userId?: string,
    isSchedule?: boolean,
  ): Promise<TelesalesTaskEntity> {
    // Tìm dữ liệu tác nghiệp
    const task = await this.taskRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`TelesalesTask with id ${id} not found`);
    }

    // Kiểm tra task có thể được edit hay không
    if (task.isEditable === false) {
      throw new BadRequestException(
        "Task này không thể được chỉnh sửa vì đã bị khóa",
      );
    }

    // Tìm cấu hình luồng quy trình xử lý phù hợp
    const activity = await this.activityRepository.findById(dto.activityId);
    if (!activity) {
      throw new NotFoundException(
        `Activity with id ${dto.activityId} not found`,
      );
    }

    // Kiểm tra trạng thái hiện tại và trạng thái mong muốn
    const currentStatusId = task.statusId ?? null;
    const expectedFromStatus = activity.fromStatusId ?? null;
    if (expectedFromStatus !== currentStatusId) {
      const statusLabel = task.status?.label || "chưa có trạng thái";
      throw new BadRequestException(
        `Hành động không hợp lệ cho trạng thái ${statusLabel}`,
      );
    }

    const targetStatus =
      activity.toStatus ||
      (await this.statusRepository.findOne({
        where: { id: activity.toStatusId },
      }));

    if (!targetStatus) {
      throw new NotFoundException(
        `Status with id ${activity.toStatusId} not found`,
      );
    }

    // Xử lý previousStatusId:
    // Use case này chỉ đi lên (forward), không bao giờ back về
    // Luôn lưu currentStatusId vào previousStatusId khi chuyển trạng thái
    // (trừ khi currentStatusId là null - tức là task chưa có trạng thái)
    // Lý do: Có thể trong cùng status A, thực hiện action A chuyển sang status A tiếp,
    // nhưng vẫn có scheduler chạy và lúc này sẽ cho phép revert dù prev và cur status giống nhau
    const newPreviousStatusId: string | null = currentStatusId || null;

    // Reset schedulerMetadata và cancel các scheduled actions cũ khi user update status thủ công
    if (task.schedulerMetadata && task.schedulerMetadata.length > 0) {
      // Cancel các jobs cũ dựa trên jobId trong metadata
      for (const schedulerMeta of task.schedulerMetadata) {
        if (schedulerMeta.jobId) {
          try {
            await this.cancelScheduledActionByJobId(schedulerMeta.jobId);
          } catch (error: any) {
            // Log error nhưng không throw để không ảnh hưởng đến việc update status chính
            this.logger.error(
              `Failed to cancel scheduled action job ${schedulerMeta.jobId}: ${error.message}`,
            );
          }
        }
      }
    }

    // Chuẩn bị schedulerMetadata cho các scheduled actions mới
    const schedulerMetadata: ScheduledActionMetadata[] = [];

    // Tạo message log
    const actionLabel = activity.action?.label || "không xác định";
    const fromStatusLabel = task.status?.label || "chưa có trạng thái";
    const toStatusLabel = targetStatus.label || "không xác định";

    const description = dto.description
      ? formatLogMessage(
          TelesalesTaskLogMessage.ACTION_EXECUTED_WITH_DESCRIPTION,
          {
            actionLabel,
            description: dto.description,
          },
        )
      : formatLogMessage(TelesalesTaskLogMessage.ACTION_EXECUTED, {
          actionLabel,
        });

    await this.logRepository.create({
      taskId: id,
      activityType: TelesalesActivityType.STATUS_TRANSITION,
      userId,
      fromStatusId: currentStatusId || undefined,
      toStatusId: activity.toStatusId,
      description,
      metadata: isSchedule
        ? {
            isSchedule: isSchedule,
            fromStatusLabel,
            toStatusLabel,
            actionLabel,
          }
        : {
            fromStatusLabel,
            toStatusLabel,
            actionLabel,
          },
    });

    // Schedule các actions tự động nếu activity có scheduledActions trong metadata
    // Chỉ xử lý time-based actions (order-status-based actions được xử lý bởi order status change handler)
    if (activity.metadata?.scheduledActions) {
      const scheduledActions = activity.metadata.scheduledActions.filter(
        (action: ScheduledAction) =>
          action.isActive !== false &&
          (action.type === "time" || action.type === "order_status"),
      );

      if (scheduledActions.length > 0) {
        const currentTime = new Date();
        // Enqueue từng scheduled action với delay tương ứng (time) hoặc chỉ lưu metadata (order_status)
        for (const scheduledAction of scheduledActions) {
          if (scheduledAction.type === "time") {
            try {
              // Enqueue và lấy job object để lấy jobId
              const job = await this.telesaleProducer.enqueueScheduledAction(
                {
                  taskId: id,
                  activityId: activity.id,
                  actionId: scheduledAction.id,
                  fromStatusId: activity.toStatusId, // Trạng thái mới sau khi chuyển
                  targetStatusId: scheduledAction.targetStatusId,
                  userId: userId,
                },
                scheduledAction.delayMs,
              );

              // Lấy jobId từ job object
              const jobId =
                job.id?.toString() ||
                `telesale_scheduled_action:${id}:${activity.id}:${scheduledAction.id}`;

              // Tính toán thời gian sẽ thực hiện (current time + delayMs)
              const scheduledTime = new Date(
                currentTime.getTime() + scheduledAction.delayMs,
              );

              // Lưu vào schedulerMetadata với jobId
              schedulerMetadata.push({
                scheduler: scheduledAction.id, // actionId
                jobId, // Job ID từ BullMQ để có thể cancel sau
                time: scheduledTime.toISOString(),
                delayMs: scheduledAction.delayMs,
                activityId: activity.id,
                actionId: scheduledAction.id,
                fromStatusId: activity.toStatusId,
                targetStatusId: scheduledAction.targetStatusId,
                actionType: scheduledAction.type,
              });
            } catch (error: any) {
              // Log error nhưng không throw để không ảnh hưởng đến việc update status chính
              console.error(
                `Failed to schedule action ${scheduledAction.id} for task ${id}: ${error.message}`,
              );
            }
          } else if (scheduledAction.type === "order_status") {
            // Không enqueue job, chỉ lưu metadata để tracking
            schedulerMetadata.push({
              scheduler: scheduledAction.id,
              activityId: activity.id,
              actionId: scheduledAction.id,
              fromStatusId: activity.toStatusId,
              targetStatusId: scheduledAction.targetStatusId,
              actionType: scheduledAction.type,
            });
          }
        }
      }
    }

    // Update task với schedulerMetadata (có thể là rỗng nếu không có scheduled actions)
    const updatedTask = await this.taskRepository.update(id, {
      statusId: activity.toStatusId,
      actionId: activity.actionId,
      isPendingInteraction: false,
      isComplete: activity.metadata?.isCompleteAction === true,
      updatedBy: userId,
      schedulerMetadata,
      previousStatusId: newPreviousStatusId,
    });

    return updatedTask;
  }

  /**
   * Cancel một scheduled action theo jobId
   * Được gọi khi cần cancel một job cụ thể từ schedulerMetadata
   */
  private async cancelScheduledActionByJobId(jobId: string): Promise<void> {
    try {
      const job = await this.telesaleQueue.getJob(jobId);
      if (job) {
        await job.remove();
        this.logger.debug(`Cancelled scheduled action job: ${jobId}`);
      } else {
        this.logger.warn(
          `Job ${jobId} not found, may have already been executed or removed`,
        );
      }
    } catch (error: any) {
      this.logger.error(
        `Failed to cancel scheduled action job ${jobId}: ${error.message}`,
        error.stack,
      );
    }
  }
}
