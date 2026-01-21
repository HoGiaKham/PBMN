import {
  Injectable,
  NotFoundException
} from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import {
  ShipmentHistorySource
} from "src/shared/enums/order.enums";
import { DataSource, EntityManager } from "typeorm";
import { OrderHistoryEntity } from "../../domain/entities/order-history.entity";
import { OrderEntity } from "../../domain/entities/order.entity";
import { UpdateOrderPaymentDto } from "../dto/update-order-payment.dto";
import {
  OrderHistoryAction,
  OrderHistoryLogMessage,
  formatHistoryMessage,
} from "../utils/order-history-log-messages.utils";

@Injectable()
export class UpdateOrderPaymentUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) { }

  async execute(
    id: string,
    userId: string,
    dto: UpdateOrderPaymentDto,
  ): Promise<OrderEntity> {

    const updatedOrder = await this.dataSource.transaction(async (manager: EntityManager) => {
      // Query order trong transaction context để đảm bảo đọc được data mới nhất
      const orderRepo = manager.getRepository(OrderEntity);
      const order = await orderRepo.findOne({
        where: { id },
      });

      if (!order) {
        throw new NotFoundException(`Order with id ${id} not found`);
      }

      await orderRepo.update(id, {
        totalAmount: dto.totalAmount,
      });

      const updatedOrder = await orderRepo.findOne({
        where: { id },
      });

      if (!updatedOrder) {
        throw new NotFoundException(`Order with id ${id} not found`);
      }
      
      // Ghi log thay đổi trạng thái
      const orderHistoryRepo = manager.getRepository(OrderHistoryEntity);

      await orderHistoryRepo.save(
        orderHistoryRepo.create({
          orderId: id,
          action: OrderHistoryAction.PAYMENT_UPDATED,
          description: formatHistoryMessage(
            OrderHistoryLogMessage.PAYMENT_UPDATED,
            {
              oldTotalAmount: order.totalAmount,
              newTotalAmount: updatedOrder.totalAmount,
            },
          ),
          changes: {
            oldTotalAmount: order.totalAmount,
            newTotalAmount: updatedOrder.totalAmount,
          },
          changedBy: userId,
          source: ShipmentHistorySource.INTERNAL,
        }),
      );

      return updatedOrder;
    });


    return updatedOrder;
  }
}
