import {
  Injectable,
  NotFoundException
} from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { User } from "src/domains/users/domain/entities/user.entity";
import {
  OrderHistoryAction,
  ShipmentHistorySource,
} from "src/shared/enums/order.enums";
import { DataSource, EntityManager } from "typeorm";
import { OrderHistoryEntity } from "../../domain/entities/order-history.entity";
import { OrderEntity } from "../../domain/entities/order.entity";
import { UpdateOrderPaymentDto } from "../dto/update-order-payment.dto";

@Injectable()
export class UpdateOrderPaymentUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) { }

  async execute(
    id: string,
    user: User,
    dto: UpdateOrderPaymentDto,
  ): Promise<OrderEntity> {
    const userId = user.id;
    const userName = user.username;
    const userFullName = user.fullName;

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

      await orderHistoryRepo.save({
        orderId: id,
        action: OrderHistoryAction.UPDATED,
        description: `Nhân viên ${userFullName} (${userName}) đã cập nhật thông tin thanh toán cho đơn hàng #${order.orderNumber}`,
        changes: {
          totalAmount: {
            old: order.totalAmount,
            new: updatedOrder.totalAmount,
          },
        },
        changedBy: userId,
        source: ShipmentHistorySource.INTERNAL,
      });

      return updatedOrder;
    });


    return updatedOrder;
  }
}
