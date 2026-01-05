import { Inject, Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Job } from "bullmq";
import { IOrderRepository } from "src/domains/orders/domain/repositories/order.repository.interface";
import { CreateFollowUpTelesalesTaskUseCase } from "src/domains/telesales/application/use-cases/create-follow-up-telesales-task.usecase";
import { DeleteScheduledActionFromMetadataUseCase } from "src/domains/telesales/application/use-cases/delete-scheduled-action-from-metadata.usecase";
import { FindTelesalesTaskActivityByIdUseCase } from "src/domains/telesales/application/use-cases/find-telesales-task-activity-by-id.usecase";
import { UpdateTelesalesTaskByOrderUseCase } from "src/domains/telesales/application/use-cases/update-telesales-task-by-order.usecase";
import { UpdateTelesalesTaskStatusBySchedulerUseCase } from "src/domains/telesales/application/use-cases/update-telesales-task-status-by-scheduler.usecase";
import { OrderStatusBasedScheduledAction } from "src/domains/telesales/domain/entities/telesales-task-activity.entity";
import {
  ScheduledActionMetadata,
  TelesalesTaskEntity,
} from "src/domains/telesales/domain/entities/telesales-task.entity";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { TelesaleTaskUpdateByOrderJob } from "src/interfaces/queue/interfaces/telesale-jobs";
import { OrderStatus } from "src/shared/enums/order.enums";
import { OrderRepositoryToken } from "src/shared/tokens/di.tokens";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { Repository } from "typeorm";

@Injectable()
export class TelesaleTaskUpdateByOrderHandler
  implements IJobHandler<TelesaleTaskUpdateByOrderJob> {
  private readonly logger = new Logger(TelesaleTaskUpdateByOrderHandler.name);
  readonly key = JOBS.TELESALE_TASK_UPDATE_BY_ORDER;

  constructor(
    @InjectRepository(TelesalesTaskEntity)
    private readonly taskRepo: Repository<TelesalesTaskEntity>,
    @Inject(OrderRepositoryToken)
    private readonly orderRepository: IOrderRepository,
    private readonly findActivityByIdUseCase: FindTelesalesTaskActivityByIdUseCase,
    private readonly deleteScheduledActionUseCase: DeleteScheduledActionFromMetadataUseCase,
    private readonly createFollowUpTaskUseCase: CreateFollowUpTelesalesTaskUseCase,
    private readonly updateTaskStatusBySchedulerUseCase: UpdateTelesalesTaskStatusBySchedulerUseCase,
    private readonly updateTelesalesTaskByOrderUseCase: UpdateTelesalesTaskByOrderUseCase,
  ) { }

  /**
   * Handler xử lý update task telesale khi có order được tạo/cập nhật
   * Kiểm tra scheduled actions với type "order_status" và thực thi nếu order status phù hợp
   * @param job - Job chứa orderId
   */
  async handle(job: Job<TelesaleTaskUpdateByOrderJob>) {
    this.logger.log(`Processing update order task for orderId ${job.data.orderId}`);

    const { orderId } = job.data;
    try {
      // 1. Lấy order để check status
      const order = await this.orderRepository.findById(orderId);

      if (!order) {
        return {
          ok: false,
          error: `Order ${orderId} not found`,
        };
      }

      // 2. Tìm task theo orderId
      const task = await this.taskRepo.findOne({
        where: { orderId },
      });


      if (!task) {
        return {
          ok: true, // Không có task thì không cần xử lý, không phải lỗi
          result: {
            success: true,
            message: `No task found for order ${orderId}`,
          },
        };
      }

      // 3. Tìm scheduled actions với type "order_status" trong schedulerMetadata
      const orderStatusScheduledActions = (task.schedulerMetadata || []).filter(
        (meta: ScheduledActionMetadata) => meta.actionType === "order_status",
      );

      if (orderStatusScheduledActions.length === 0) {
        if (order.orderStatus === OrderStatus.DELIVERED) {
          await this.updateTelesalesTaskByOrderUseCase.execute(null, { orderId });
        }

        return {
          ok: true,
          result: {
            success: true,
            message: `No order_status scheduled actions found for task ${task.id}`,
          },
        };
      }

      // 4. Xử lý từng scheduled action
      const processedActions: string[] = [];
      for (const scheduledActionMeta of orderStatusScheduledActions) {
        try {
          // 4.1. Lấy activity và kiểm tra scheduled action config
          const activity = await this.findActivityByIdUseCase.execute(
            scheduledActionMeta.activityId,
          );

          if (!activity || !activity.metadata?.scheduledActions) {
            this.logger.warn(
              `Activity ${scheduledActionMeta.activityId} not found or has no scheduled actions`,
            );
            continue;
          }

          // 4.2. Tìm scheduled action config theo actionId
          const scheduledActionConfig = activity.metadata.scheduledActions.find(
            (action: any) => action.id === scheduledActionMeta.actionId,
          ) as OrderStatusBasedScheduledAction | undefined;

          if (!scheduledActionConfig) {
            this.logger.warn(
              `Scheduled action ${scheduledActionMeta.actionId} not found in activity metadata`,
            );
            continue;
          }

          // 4.3. Kiểm tra điều kiện
          if (
            scheduledActionConfig.isActive === false ||
            !activity.isActive ||
            scheduledActionConfig.type !== "order_status"
          ) {
            this.logger.warn(
              `Scheduled action ${scheduledActionMeta.actionId} is not active or activity is not active or type is not order_status, skipping scheduled action`,
            );
            continue;
          }

          // 4.4. Kiểm tra order status có trong danh sách orderStatuses không
          if (
            !scheduledActionConfig.orderStatuses ||
            !scheduledActionConfig.orderStatuses.includes(order.orderStatus)
          ) {
            this.logger.warn(
              `Order status ${order.orderStatus} not in scheduled action config ${scheduledActionConfig.orderStatuses}, skipping scheduled action`,
            );
            continue; // Order status không match, skip
          }

          // 4.5. Kiểm tra task status có khớp với fromStatusId không
          if (task.statusId !== scheduledActionMeta.fromStatusId) {
            this.logger.warn(
              `Task ${task.id} status changed from ${scheduledActionMeta.fromStatusId} to ${task.statusId}, skipping scheduled action`,
            );
            continue;
          }

          // 4.6. Thực thi scheduled action (tương tự execute-scheduled-action-immediately.usecase.ts 167-184)
          const allowFollowUpCreation =
            activity.metadata?.isCompleteAction === true;

          if (task.isComplete && allowFollowUpCreation) {
            this.logger.log(`Creating follow up task for task ${task.id} with target status ${scheduledActionMeta.targetStatusId}`);
            // Tạo task mới với trạng thái targetStatusId
            await this.createFollowUpTaskUseCase.execute({
              sourceTask: task,
              targetStatusId: scheduledActionMeta.targetStatusId,
              initiatedBy: undefined, // System-initiated, không có userId
            });
          } else {
            this.logger.log(`Updating task status for task ${task.id} with target status ${scheduledActionMeta.targetStatusId}`);
            // Update statusId = targetStatusId, actionId = null, isPendingInteraction = true
            await this.updateTaskStatusBySchedulerUseCase.execute(
              task.id,
              scheduledActionMeta.targetStatusId,
              undefined, // System-initiated, không có userId
            );
          }

          // 4.7. Xóa scheduled action khỏi schedulerMetadata
          // Với order_status actions không có jobId, method sẽ match theo actionId + activityId
          await this.deleteScheduledActionUseCase.execute(
            task.id,
            scheduledActionMeta.jobId || "", // order_status actions không có jobId
            scheduledActionMeta.actionId,
            scheduledActionMeta.activityId,
          );

          processedActions.push(scheduledActionMeta.actionId);
        } catch (error: any) {
          this.logger.error(
            `Failed to process scheduled action ${scheduledActionMeta.actionId} for task ${task.id}: ${error.message}`,
            error.stack,
          );
          // Continue với action tiếp theo
        }
      }

      return {
        ok: true,
        result: {
          success: true,
          orderId,
          processedActions,
          message: `Processed ${processedActions.length} scheduled action(s)`,
        },
      };
    } catch (error: any) {
      this.logger.error(
        `Failed to process telesale task update by order for orderId ${orderId}: ${error.message}`,
        error.stack,
      );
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
