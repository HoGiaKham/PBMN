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
import { OrderItemEntity } from "../../domain/entities/order-item.entity";
import { OrderEntity } from "../../domain/entities/order.entity";
import { UpdateOrderItemDto } from "../dto/update-order-item.dto";
import {
  calculateOrderTotals,
  calculateSubtotal,
} from "../utils/order.utils";

@Injectable()
export class UpdateOrderItemUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async execute(
    orderItemId: string,
    user: User,
    dto: UpdateOrderItemDto,
  ): Promise<OrderItemEntity> {
    const userId = user.id;
    const userName = user.username;
    const userFullName = user.fullName;

    return this.dataSource.transaction(async (manager: EntityManager) => {
      const orderItemRepo = manager.getRepository(OrderItemEntity);
      const orderRepo = manager.getRepository(OrderEntity);
      const orderHistoryRepo = manager.getRepository(OrderHistoryEntity);

      // 1. Find order item với order relation
      const orderItem = await orderItemRepo.findOne({
        where: { id: orderItemId },
        relations: ["order"],
      });

      if (!orderItem) {
        throw new NotFoundException(`Order item with id ${orderItemId} not found`);
      }

      const order = orderItem.order;
      if (!order) {
        throw new NotFoundException(`Order not found for item ${orderItemId}`);
      }

      // 2. Lưu giá trị cũ để ghi log
      const oldQuantity = orderItem.quantity;
      const oldPrice = orderItem.price;
      const oldDiscount = orderItem.discount || 0;
      const oldTotal = orderItem.total;

      // 3. Tính toán giá trị mới
      const newDiscount = dto.discount || 0;
      const newTotal = orderItem.isGift
        ? 0
        : dto.quantity * dto.price - newDiscount;

      // 4. Update order item
      await orderItemRepo.update(orderItemId, {
        quantity: dto.quantity,
        price: dto.price,
        discount: newDiscount,
        total: newTotal,
      });

      // 5. Lấy tất cả items của order để tính lại subtotal
      const allItems = await orderItemRepo.find({
        where: { orderId: order.id },
      });

      // 6. Tính lại subtotal từ tất cả items
      const newSubtotal = calculateSubtotal(
        allItems.map((item) => ({
          quantity: item.quantity,
          price: item.price,
          discount: item.discount || 0,
          isGift: item.isGift,
          weight: item.weight,
        })),
      );

      // 7. Tính lại totalAmount của order
      const totals = calculateOrderTotals(
        newSubtotal,
        order.discount,
        order.shippingFee,
        order.tax,
      );

      // 8. Update order totals
      await orderRepo.update(order.id, {
        subtotal: totals.subtotal,
        totalAmount: totals.totalAmount,
        updatedBy: userId,
      });

      // 9. Ghi log vào order history
      await orderHistoryRepo.save({
        orderId: order.id,
        action: OrderHistoryAction.UPDATED,
        description: `Nhân viên ${userFullName} (${userName}) đã cập nhật sản phẩm "${orderItem.title}" trong đơn hàng #${order.orderNumber}`,
        changes: {
          itemId: orderItemId,
          itemTitle: orderItem.title,
          quantity: {
            old: oldQuantity,
            new: dto.quantity,
          },
          price: {
            old: oldPrice,
            new: dto.price,
          },
          discount: {
            old: oldDiscount,
            new: newDiscount,
          },
          total: {
            old: oldTotal,
            new: newTotal,
          },
          orderSubtotal: {
            old: order.subtotal,
            new: totals.subtotal,
          },
          orderTotalAmount: {
            old: order.totalAmount,
            new: totals.totalAmount,
          },
        },
        changedBy: userId,
        source: ShipmentHistorySource.INTERNAL,
      });

      // 10. Return updated order item
      const updatedItem = await orderItemRepo.findOne({
        where: { id: orderItemId },
      });

      if (!updatedItem) {
        throw new NotFoundException(
          `Order item with id ${orderItemId} not found after update`,
        );
      }

      return updatedItem;
    });
  }
}
