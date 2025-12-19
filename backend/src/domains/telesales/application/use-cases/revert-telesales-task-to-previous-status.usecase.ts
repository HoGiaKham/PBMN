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
import { TelesalesTaskStatusEntity } from "../../domain/entities/telesales-task-status.entity";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { ITelesalesTaskActivityRepository } from "../../domain/repositories/telesales-task-activity.repository.interface";
import { ITelesalesTaskLogRepository } from "../../domain/repositories/telesales-task-log.repository.interface";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";

@Injectable()
export class RevertTelesalesTaskToPreviousStatusUseCase {
  private readonly logger = new Logger(
    RevertTelesalesTaskToPreviousStatusUseCase.name,
  );

  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    @Inject(TelesalesTaskActivityRepositoryToken)
    private readonly activityRepository: ITelesalesTaskActivityRepository,
    @Inject(TelesalesTaskLogRepositoryToken)
    private readonly logRepository: ITelesalesTaskLogRepository,
    @InjectRepository(TelesalesTaskStatusEntity)
    private readonly statusRepository: Repository<TelesalesTaskStatusEntity>,
    @InjectQueue(QUEUES.TELESALE)
    private readonly telesaleQueue: Queue,
  ) { }

  /**
   * Execute use case: Back về trạng thái trước đó
   */
  async execute(id: string, userId?: string): Promise<TelesalesTaskEntity> {
    // 1. Tìm task hiện tại
    const task = await this.taskRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`TelesalesTask with id ${id} not found`);
    }

    // Kiểm tra task có thể được edit hay không
    if (task.isEditable === false) {
      throw new BadRequestException("Task này không thể được chỉnh sửa vì đã bị khóa");
    }

    // 2. Kiểm tra xem có previousStatusId không
    if (!task.previousStatusId) {
      throw new BadRequestException(
        "Không có trạng thái trước đó để quay lại",
      );
    }

    // 3. Tìm activity phù hợp để chuyển từ currentStatusId về previousStatusId
    const currentStatusId = task.statusId ?? null;
    // const activities = await this.activityRepository.findByFromStatusId(
    //   currentStatusId,
    // );

    // // Tìm activity có toStatusId === previousStatusId
    // const revertActivity = activities.find(
    //   (activity) => activity.toStatusId === task.previousStatusId,
    // );

    // if (!revertActivity) {
    //   const currentStatusLabel =
    //     task.status?.label || "chưa có trạng thái";
    //   const previousStatusLabel =
    //     task.previousStatus?.label || task.previousStatusId;
    //   throw new BadRequestException(
    //     `  trạng thái "${previousStatusLabel}" từ trạng thái "${currentStatusLabel}"`,
    //   );
    // }

    // // 4. Lấy target status
    // const targetStatus =
    //   revertActivity.toStatus ||
    //   (await this.statusRepository.findOne({
    //     where: { id: revertActivity.toStatusId },
    //   }));

    // if (!targetStatus) {
    //   throw new NotFoundException(
    //     `Status with id ${revertActivity.toStatusId} not found`,
    //   );
    // }

    // 5. Clear các scheduled jobs (remove cùng lúc, không await trong vòng lặp)
    if (task.schedulerMetadata && task.schedulerMetadata.length > 0) {
      const cancelPromises = task.schedulerMetadata
        .filter((schedulerMeta) => schedulerMeta.jobId)
        .map((schedulerMeta) =>
          this.cancelScheduledActionByJobId(schedulerMeta.jobId!).catch(
            (error: any) => {
              this.logger.error(
                `Failed to cancel scheduled action job ${schedulerMeta.jobId}: ${error.message}`,
              );
            },
          ),
        );

      // Await tất cả promises cùng lúc
      await Promise.all(cancelPromises);
    }

    // 6. Tạo log
    // const actionLabel = task.previousStatus?.action?.label || "không xác định";
    const fromStatusLabel = task.status?.label || "chưa có trạng thái";
    const toStatusLabel = task.previousStatus?.label || "không xác định";

    const description = formatLogMessage(
      TelesalesTaskLogMessage.ACTION_EXECUTED,
      {
        actionLabel: `Quay lại: ${toStatusLabel}`,
      },
    );

    await this.logRepository.create({
      taskId: id,
      activityType: TelesalesActivityType.STATUS_TRANSITION,
      userId,
      fromStatusId: currentStatusId || undefined,
      toStatusId: task.previousStatusId,
      description,
      metadata: {
        fromStatusLabel,
        toStatusLabel,
        actionLabel: `Quay lại: ${toStatusLabel}`,
        isRevert: true,
      },
    });

    // 7. Update task: chuyển về previousStatusId và clear previousStatusId
    const updatedTask = await this.taskRepository.update(id, {
      statusId: task.previousStatusId,
      actionId: null,
      isPendingInteraction: true,
      isComplete: false,
      updatedBy: userId,
      schedulerMetadata: [], // Clear schedulerMetadata
      previousStatusId: null, // Clear previousStatusId sau khi back
    });

    return updatedTask;
  }

  /**
   * Cancel một scheduled action theo jobId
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

