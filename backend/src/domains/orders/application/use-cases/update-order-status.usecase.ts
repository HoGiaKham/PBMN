import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import {
  OrderStatus,
  ShipmentStatus,
  ShipmentHistorySource,
} from "src/shared/enums/order.enums";
import { DataSource, EntityManager } from "typeorm";
import { OrderEntity } from "../../domain/entities/order.entity";
import { OrderHistoryEntity } from "../../domain/entities/order-history.entity";
import { UpdateOrderStatusDto } from "../dto/update-order-status.dto";
import {
  OrderHistoryAction,
  OrderHistoryLogMessage,
  formatHistoryMessage,
} from "../utils/order-history-log-messages.utils";
import { TelesaleProducer } from "src/interfaces/queue/producers/telesale.producer";

@Injectable()
export class UpdateOrderStatusUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly telesaleProducer: TelesaleProducer,
  ) { }

  async execute(
    id: string,
    userId: string,
    dto: UpdateOrderStatusDto,
  ): Promise<OrderEntity> {
    // Lưu thông tin cần thiết để sử dụng sau khi transaction thành công
    let shouldEnqueueConversion = false;

    const updatedOrder = await this.dataSource.transaction(async (manager: EntityManager) => {
      // Query order trong transaction context để đảm bảo đọc được data mới nhất
      const orderRepo = manager.getRepository(OrderEntity);
      const order = await orderRepo.findOne({
        where: { id },
        relations: ["currentShipment"],
      });

      if (!order) {
        throw new NotFoundException(`Order with id ${id} not found`);
      }

      if (
        dto.orderStatus === OrderStatus.NEW &&
        order.currentShipment &&
        order.currentShipment.status !== ShipmentStatus.DRAFT
      ) {
        throw new BadRequestException(`Đơn hàng hiện tại đã được vận đơn.`);
      }

      const orderUpdates: Partial<OrderEntity> = {
        orderStatus: dto.orderStatus,
        updatedBy: userId,
      };

      await manager.update(OrderEntity, id, orderUpdates);

      // Query lại order trong transaction context để đảm bảo trả về data đã update
      const updatedOrder = await orderRepo.findOne({ where: { id } });
      if (!updatedOrder) {
        throw new NotFoundException(
          `Order with id ${id} not found after update`,
        );
      }

      // Kiểm tra điều kiện để gửi conversion order job (sẽ thực hiện sau khi transaction thành công)
      shouldEnqueueConversion = updatedOrder.orderStatus === OrderStatus.CONFIRMED;

      // Ghi log thay đổi trạng thái
      const orderHistoryRepo = manager.getRepository(OrderHistoryEntity);
      const orderWithNumber = await orderRepo.findOne({
        where: { id },
        select: ["id", "orderNumber"],
      });

      await orderHistoryRepo.save(
        orderHistoryRepo.create({
          orderId: id,
          action: OrderHistoryAction.STATUS_CHANGED,
          oldStatus: order.orderStatus,
          newStatus: dto.orderStatus,
          description: formatHistoryMessage(
            OrderHistoryLogMessage.STATUS_CHANGED,
            {
              oldStatus: order.orderStatus,
              newStatus: dto.orderStatus,
            },
          ),
          changes: {
            orderNumber: orderWithNumber?.orderNumber,
            previousStatus: order.orderStatus,
            newStatus: dto.orderStatus,
          },
          changedBy: userId,
          source: ShipmentHistorySource.INTERNAL,
        }),
      );

      return updatedOrder;
    });

    // Chỉ thực hiện sau khi transaction đã commit thành công để tránh conflict dữ liệu
    if (shouldEnqueueConversion) {
      try {
        await this.telesaleProducer.enqueueConversionOrder({ orderId: id });
      } catch (error: any) {
        console.error(`Failed to enqueue conversion order job for order ${id}: ${error.message}`);
      }
    }

    return updatedOrder;
  }
}
