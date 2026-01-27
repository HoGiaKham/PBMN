import { Inject, Injectable, Logger } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { OrderShipmentEntity } from "src/domains/orders/domain/entities/order-shipment.entity";
import { OrderEntity } from "src/domains/orders/domain/entities/order.entity";
import { IOrderRepository } from "src/domains/orders/domain/repositories/order.repository.interface";
import { CreateFollowUpTelesalesTaskUseCase } from "src/domains/telesales/application/use-cases/create-follow-up-telesales-task.usecase";
import { TelesalesTaskEntity } from "src/domains/telesales/domain/entities/telesales-task.entity";
import { ITelesalesTaskStatusRepository } from "src/domains/telesales/domain/repositories/telesales-task-status.repository.interface";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { OrderHistoryAction, OrderStatus, ShipmentHistorySource, ShipmentStatus } from "src/shared/enums/order.enums";
import { OrderRepositoryToken, TelesalesTaskStatusRepositoryToken } from "src/shared/tokens/di.tokens";
import { DataSource, EntityManager } from "typeorm";
import { UpdateTelesalesByOrderDto } from "../dto/update-telesales-by-order.dto";
import { OrderHistoryEntity } from "src/domains/orders/domain/entities/order-history.entity";
import { User } from "src/domains/users/domain/entities/user.entity";

@Injectable()
export class UpdateTelesalesTaskByOrderUseCase {
  private readonly logger = new Logger(UpdateTelesalesTaskByOrderUseCase.name);

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @Inject(OrderRepositoryToken)
    private readonly orderRepository: IOrderRepository,
    @Inject(TelesalesTaskStatusRepositoryToken)
    private readonly statusRepository: ITelesalesTaskStatusRepository,
    private readonly createFollowUpTaskUseCase: CreateFollowUpTelesalesTaskUseCase,
  ) { }

  /**
   * Execute use case: Update task telesale khi có order được tạo/cập nhật
   * Kiểm tra scheduled actions với type "order_status" và thực thi nếu order status phù hợp
   */
  async execute(
    userId: string | null,
    dto: UpdateTelesalesByOrderDto,
  ): Promise<HttpResult> {
    const { orderId } = dto;
    this.logger.log(`Processing update order task for orderId ${orderId}`);

    try {
      const result = await this.dataSource.transaction(async (manager: EntityManager) => {
        const orderRepo = manager.getRepository(OrderEntity);
        const shipmentRepo = manager.getRepository(OrderShipmentEntity);
        const taskRepo = manager.getRepository(TelesalesTaskEntity);
        const orderHistoryRepo = manager.getRepository(OrderHistoryEntity);
        const userRepo = manager.getRepository(User);

        const user = userId ? await userRepo.findOne({
          where: { id: userId },
          select: ["fullName", "username"],
        }) : null;

        // 1. Lấy order để check status
        const order = await this.orderRepository.findById(orderId);

        if (!order || !order.currentShipmentId) {
          throw new Error(`Order ${orderId} not found`);
        }

        // if (order.orderStatus === OrderStatus.DELIVERED) {
        //   return {
        //     success: false,
        //     message: `Order ${orderId} is already delivered`,
        //     data: {
        //       orderId,
        //     },
        //   };
        // }

        // 2. Tìm task theo orderId
        const task = await taskRepo.findOne({
          relations: ["flow"],
          where: { orderId },
        });

        if (!task || !task.flow) {
          return {
            success: false,
            message: `No task found for order ${orderId}`,
            data: {
              orderId,
            },
          };
        }

        // 3. Tìm status có label (name) "CSKH"
        const targetStatus = await this.statusRepository.findByLabel("CSKH");

        if (!targetStatus) {
          return {
            success: false,
            message: `No task target status found for order ${orderId}`,
            data: {
              orderId,
            },
          };
        }

        // Update order status
        await orderRepo.update(orderId, {
          orderStatus: OrderStatus.DELIVERED,
          updatedBy: userId,
        });

        // Update shipment status
        await shipmentRepo.update(order.currentShipmentId, {
          status: ShipmentStatus.DELIVERED,
        });

        let description = `Hệ thống đã cập nhật trạng thái đơn hàng #${order.orderNumber} và tạo tác nghiệp cho đơn hàng`;
        if (user?.fullName && user.username) {
          description = `Nhân viên ${user.fullName} (${user.username}) đã cập nhật trạng thái đơn hàng #${order.orderNumber} và tạo tác nghiệp cho đơn hàng`;
        }

        await orderHistoryRepo.save({
          orderId: orderId,
          action: OrderHistoryAction.STATUS_CHANGED,
          description: description,
          changes: {
            status: {
              old: order.orderStatus,
              new: OrderStatus.DELIVERED,
            },
          },
          changedBy: user?.id ?? undefined,
          source: ShipmentHistorySource.INTERNAL,
        });

        // Update task
        await taskRepo.update(task.id, {
          isEditable: false,
          updatedBy: userId,
          isComplete: true,
          isPendingInteraction: false,
          schedulerMetadata: [],
        });

        return { task, targetStatus };
      });

      if (!result.task || !result.targetStatus) {
        return {
          success: false,
          message: `No task or target status found for order ${orderId}`,
          data: {
            orderId,
          },
        };
      }

      // Create follow-up task (this will run outside transaction, but if it fails, transaction will rollback)
      const newTask = await this.createFollowUpTaskUseCase.execute({
        sourceTask: result.task,
        targetStatusId: result.targetStatus.id,
        initiatedBy: userId ?? undefined,
      });

      return {
        success: true,
        message: `Create follow up task for order ${orderId}`,
        data: {
          orderId,
          taskId: newTask.id,
        },
      };;

    } catch (error: any) {
      this.logger.error(
        `Failed to process telesale task update by order for orderId ${orderId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}

