import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { ShippingProviderFactory } from "src/application/shipping/factories/shipping-provider.factory";
import { CancelShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";
import { User } from "src/domains/users/domain/entities/user.entity";
import {
  OrderHistoryAction,
  OrderStatus,
  ShipmentHistorySource,
  ShipmentStatus,
  ShippingProvider,
} from "src/shared/enums/order.enums";
import { DataSource } from "typeorm";
import { OrderHistoryEntity } from "../../domain/entities/order-history.entity";
import { OrderShipmentHistoryEntity } from "../../domain/entities/order-shipment-history.entity";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderEntity } from "../../domain/entities/order.entity";
import { CancelShipmentDto } from "../dto/cancel-shipment.dto";
import { 
  ShipmentHistoryAction
} from "../utils/history-log-messages.utils";

/**
 * Use-case để hủy vận đơn
 * Sử dụng ShippingProviderFactory để lấy provider phù hợp
 * Cập nhật trạng thái vận đơn trong database
 */
@Injectable()
export class CancelShipmentUseCase {
  constructor(
    @Inject(ShippingProviderFactory)
    private readonly shippingFactory: ShippingProviderFactory,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) { }

  async execute(user: User, dto: CancelShipmentDto): Promise<OrderShipmentEntity> {
    const userId = user.id;
    const userName = user.username;
    const userFullName = user.fullName;

    return this.dataSource.transaction(async (manager) => {
      const orderRepo = manager.getRepository(OrderEntity);
      const shipmentRepo = manager.getRepository(OrderShipmentEntity);
      const historyRepo = manager.getRepository(OrderShipmentHistoryEntity);
      const orderHistoryRepo = manager.getRepository(OrderHistoryEntity);

      // 1. Tìm thông tin đơn hàng
      const order = await orderRepo.findOne({
        where: { id: dto.orderId },
      });
      if (!order) {
        throw new BadRequestException(`Không tìm thấy đơn hàng hợp lệ`);
      }

      // 2. Tìm thông tin vận đơn
      const shipment = await shipmentRepo.findOne({
        where: { id: dto.orderShipmentId, orderId: dto.orderId },
      });
      if (!shipment) {
        throw new BadRequestException(`Không tìm thấy vận đơn hợp lệ`);
      }

      // 4. Check if shipment is already cancelled
      if (shipment.status === ShipmentStatus.CANCELLED) {
        throw new BadRequestException(`Vận đơn ${shipment.trackingNumber} của đơn hàng #${order.orderNumber} đã được hủy`);
      }

      // 5. Verify shipping provider is set
      const provider = shipment.shippingProvider;
      if (!provider) {
        throw new BadRequestException(`Không tìm thấy nhà vận chuyển trong vận đơn ${shipment.trackingNumber} của đơn hàng #${order.orderNumber}`);
      }

      // 6. Xử lý provider khác INTERNAL - chỉ update entity, không gọi API
      if (provider !== ShippingProvider.INTERNAL) {
        // 7. Get configId from shipment metadata (chỉ cần cho external providers)
        if (!shipment.trackingNumber || !shipment.metadata?.configId) {
          throw new BadRequestException(`Đơn hàng không hợp lệ`);
        }

        // 8. Build payload for provider với shopId từ shipment metadata
        const payload: CancelShipmentPayload = {
          orderId: order.id,
          trackingCode: shipment.trackingNumber,
          configId: shipment.metadata?.configId,
          metadata: {
            shopId: shipment.metadata?.shopId,
          },
        };

        // 9. Get shipping provider and cancel shipment
        const shippingProvider = this.shippingFactory.getProviderByEnum(provider);
        if (!shippingProvider) {
          throw new BadRequestException(`Đơn vị vận chuyển ${provider} không khả dụng`);
        }

        const cancelResult = await shippingProvider.cancelShipment(payload);

        if (!cancelResult.success) {
          throw new Error(`Hủy vận đơn thất bại`);
        }
      }

      // 10. Cập nhật trạng thái của 
      await shipmentRepo.update(dto.orderShipmentId, {
        status: ShipmentStatus.CANCELLED,
      });

      // 11. Update order status to CANCELLED and move currentShipment to lastShipment
      await orderRepo.update(dto.orderId, {
        currentShipmentId: null,
        lastShipmentId: shipment.id,
        orderStatus: OrderStatus.CANCELLED, // Khi confirm thì nhân viên kho có thể vận đơn nếu hủy vận đơn thì chuyển ngược lại thành CONFIRMED
      });

      await orderHistoryRepo.save({
        orderId: dto.orderId,
        action: OrderHistoryAction.CANCELLED,
        description: `Nhân viên ${userFullName} (${userName}) đã hủy vận đơn ${shipment.trackingNumber} của đơn hàng #${order.orderNumber}`,
        changes: {
          status: {
            old: order.orderStatus,
            new: OrderStatus.CANCELLED,
          },
        },
        changedBy: userId,
        source: ShipmentHistorySource.INTERNAL,
      });

      // 12. Tạo lịch sử thay đổi trạng thái vận đơn
      await historyRepo.save({
        shipmentId: shipment.id,
        action: ShipmentHistoryAction.CANCELLED,
        description: `Nhân viên ${userFullName} (${userName}) đã hủy vận đơn ${shipment.trackingNumber} của đơn hàng #${order.orderNumber}`,
        changes: {
          status: {
            old: shipment.status,
            new: ShipmentStatus.CANCELLED,
          },
        },
        changedBy: userId,
        source: ShipmentHistorySource.INTERNAL,
      });

      // 13. Get updated shipment to return
      const updatedShipment = await shipmentRepo.findOne({
        where: { id: dto.orderShipmentId },
      });

      if (!updatedShipment) {
        throw new Error(
          `Shipment ${dto.orderShipmentId} not found after update`,
        );
      }

      return updatedShipment;
    });
  }
}
