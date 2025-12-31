import { Inject, Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { IOrderRepository } from "src/domains/orders/domain/repositories/order.repository.interface";
import { CreateFollowUpTelesalesTaskUseCase } from "src/domains/telesales/application/use-cases/create-follow-up-telesales-task.usecase";
import {
  TelesalesTaskEntity
} from "src/domains/telesales/domain/entities/telesales-task.entity";
import { ITelesalesTaskStatusRepository } from "src/domains/telesales/domain/repositories/telesales-task-status.repository.interface";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { OrderRepositoryToken, TelesalesTaskStatusRepositoryToken } from "src/shared/tokens/di.tokens";
import { Repository } from "typeorm";
import { UpdateTelesalesByOrderDto } from "../dto/update-telesales-by-order.dto";

@Injectable()
export class UpdateTelesalesTaskByOrderUseCase {
  private readonly logger = new Logger(UpdateTelesalesTaskByOrderUseCase.name);

  constructor(
    @InjectRepository(TelesalesTaskEntity)
    private readonly taskRepo: Repository<TelesalesTaskEntity>,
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
      // 1. Lấy order để check status
      const order = await this.orderRepository.findById(orderId);

      if (!order) {
        throw new Error(`Order ${orderId} not found`);
      }

      // 2. Tìm task theo orderId
      const task = await this.taskRepo.findOne({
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

      const newTask = await this.createFollowUpTaskUseCase.execute({
        sourceTask: task,
        targetStatusId: targetStatus.id,
        initiatedBy: userId || undefined,
      });

      return {
        success: true,
        message: `Create follow up task for order ${orderId}`,
        data: {
          orderId,
          taskId: newTask.id,
        },
      };
    } catch (error: any) {
      this.logger.error(
        `Failed to process telesale task update by order for orderId ${orderId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}

