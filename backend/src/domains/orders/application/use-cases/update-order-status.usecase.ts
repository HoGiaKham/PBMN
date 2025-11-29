import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { OrderRepositoryToken } from "src/shared/tokens/di.tokens";
import { OrderEntity, OrderStatusTimeline } from "../../domain/entities/order.entity";
import { UpdateOrderStatusDto } from "../dto/update-order-status.dto";
import { OrderStatus } from "src/shared/enums/order.enums";
import { IOrderRepository } from "../../domain/repositories/order.repository.interface";
import { FindOrderByIdUseCase } from "./find-order-by-id.usecase";

@Injectable()
export class UpdateOrderStatusUseCase {
  constructor(
    @Inject(OrderRepositoryToken)
    private readonly orderRepository: IOrderRepository,
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly findOrderById: FindOrderByIdUseCase,
  ) {}

  private buildStatusTimeline(
    current: OrderStatusTimeline | null | undefined,
    status: OrderStatus,
    hasChanged: boolean,
  ): OrderStatusTimeline {
    const nextTimeline: OrderStatusTimeline = { ...(current || {}) };
    const now = new Date();
    nextTimeline.statusUpdatedAt = now;

    if (hasChanged) {
      switch (status) {
        case OrderStatus.CONFIRMED:
          nextTimeline.confirmedAt = now;
          break;
        case OrderStatus.SHIPPED:
          nextTimeline.shippedAt = now;
          break;
        case OrderStatus.DELIVERED:
          nextTimeline.deliveredAt = now;
          break;
        case OrderStatus.CANCELLED:
          nextTimeline.cancelledAt = now;
          break;
        default:
          break;
      }
    }

    return nextTimeline;
  }

  async execute(id: string, userId: string, dto: UpdateOrderStatusDto): Promise<OrderEntity> {
    const order = await this.findOrderById.execute(id);
    if (!order) {
      throw new NotFoundException(`Order with id ${id} not found`);
    }

    return await this.dataSource.transaction(async (manager) => {
      const statusChanged = dto.orderStatus !== order.orderStatus;
      const orderUpdates: Partial<OrderEntity> = {
        orderStatus: dto.orderStatus,
        updatedBy: userId,
        statusTimeline: this.buildStatusTimeline(
          order.statusTimeline,
          dto.orderStatus,
          statusChanged,
        ),
      };

      await manager.update(OrderEntity, id, orderUpdates);

      const updatedOrder = await this.findOrderById.execute(id);
      if (!updatedOrder) {
        throw new NotFoundException(`Order with id ${id} not found after update`);
      }

      return updatedOrder;
    });
  }
}

