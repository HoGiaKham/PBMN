import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { OrderRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderRepository } from "../../domain/repositories/order.repository.interface";
import { OrderEntity } from "../../domain/entities/order.entity";
import { OrderHistoryEntity } from "../../domain/entities/order-history.entity";
import { ShipmentHistorySource } from "src/shared/enums/order.enums";
import {
  OrderHistoryAction,
  OrderHistoryLogMessage,
  formatOrderHistoryMessage,
} from "../utils/order-history-log-messages.utils";

@Injectable()
export class DeleteOrderUseCase {
  constructor(
    @Inject(OrderRepositoryToken)
    private readonly orderRepository: IOrderRepository,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async execute(id: string, userId?: string): Promise<void> {
    return this.dataSource.transaction(async (manager) => {
      const orderRepo = manager.getRepository(OrderEntity);
      const orderHistoryRepo = manager.getRepository(OrderHistoryEntity);

      // Lấy thông tin order trước khi xóa để ghi log
      // Sử dụng withDeleted() để có thể tìm cả order đã bị soft delete
      const order = await orderRepo.findOne({
        where: { id },
        select: ["id", "orderNumber", "deletedAt"],
        withDeleted: true, // Cho phép tìm cả order đã bị soft delete
      });

      if (!order) {
        throw new NotFoundException(`Order with id ${id} not found`);
      }

      // Kiểm tra nếu order đã bị xóa rồi
      if (order.deletedAt) {
        throw new NotFoundException(
          `Order with id ${id} has already been deleted`,
        );
      }

      // Ghi log xóa đơn hàng (trước khi soft delete)
      if (userId) {
        await orderHistoryRepo.save(
          orderHistoryRepo.create({
            orderId: id,
            action: OrderHistoryAction.DELETED,
            oldStatus: undefined,
            newStatus: undefined,
            description: formatOrderHistoryMessage(
              OrderHistoryLogMessage.ORDER_DELETED,
              {
                orderNumber: order.orderNumber,
              },
            ),
            changes: {
              orderNumber: order.orderNumber,
              deletedAt: new Date(),
            },
            changedBy: userId,
            source: ShipmentHistorySource.INTERNAL,
          }),
        );
      }

      // Soft delete: set deletedAt và deletedBy
      await orderRepo.update(id, {
        deletedBy: userId || null,
      });

      // TypeORM sẽ tự động set deletedAt khi sử dụng softRemove
      await orderRepo.softRemove(order);
    });
  }
}
