import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { OrderRepositoryToken } from "src/shared/tokens/di.tokens";
import { OrderEntity } from "../../domain/entities/order.entity";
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

  async execute(id: string, userId: string, dto: UpdateOrderStatusDto): Promise<OrderEntity> {
    const order = await this.findOrderById.execute(id);
    if (!order) {
      throw new NotFoundException(`Order with id ${id} not found`);
    }

    return await this.dataSource.transaction(async (manager) => {
      const orderUpdates: Partial<OrderEntity> = {
        orderStatus: dto.orderStatus,
        updatedBy: userId,
        statusUpdatedAt: new Date(),
      };

      if (dto.orderStatus !== order.orderStatus) {
        switch (dto.orderStatus) {
          case OrderStatus.CONFIRMED:
            orderUpdates.confirmedAt = new Date();
            break;
          case OrderStatus.SHIPPED:
            orderUpdates.shippedAt = new Date();
            break;
          case OrderStatus.DELIVERED:
            orderUpdates.deliveredAt = new Date();
            orderUpdates.actualDeliveryDate = new Date();
            break;
          case OrderStatus.CANCELLED:
            orderUpdates.cancelledAt = new Date();
            break;
        }
      }

      await manager.update(OrderEntity, id, orderUpdates);

      const updatedOrder = await this.findOrderById.execute(id);
      if (!updatedOrder) {
        throw new NotFoundException(`Order with id ${id} not found after update`);
      }

      return updatedOrder;
    });
  }
}

