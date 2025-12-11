import { Injectable, Inject } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { ShippingProviderFactory } from "src/application/shipping/factories/shipping-provider.factory";
import { CancelShipmentDto } from "../dto/cancel-shipment.dto";
import { CancelShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderShipmentHistoryEntity } from "../../domain/entities/order-shipment-history.entity";
import { OrderEntity } from "../../domain/entities/order.entity";
import {
  OrderStatus,
  ShipmentStatus,
  ShippingProvider,
  ShipmentHistorySource,
} from "src/shared/enums/order.enums";
import {
  ShipmentHistoryAction,
  ShipmentHistoryLogMessage,
  formatShipmentHistoryMessage,
} from "../utils/shipment-history-log-messages.utils";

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
  ) {}

  async execute(
    userId: string,
    dto: CancelShipmentDto,
  ): Promise<OrderShipmentEntity> {
    return this.dataSource.transaction(async (manager) => {
      const orderRepo = manager.getRepository(OrderEntity);
      const shipmentRepo = manager.getRepository(OrderShipmentEntity);
      const historyRepo = manager.getRepository(OrderShipmentHistoryEntity);

      // 1. Verify order exists
      const order = await orderRepo.findOne({
        where: { id: dto.orderId },
      });
      if (!order) {
        throw new Error(`Order with id ${dto.orderId} not found`);
      }

      // 2. Get shipment to get trackingNumber and configId
      const shipment = await shipmentRepo.findOne({
        where: { id: dto.orderShipmentId },
      });
      if (!shipment) {
        throw new Error(`Shipment with id ${dto.orderShipmentId} not found`);
      }

      // 3. Verify shipment belongs to order
      if (shipment.orderId !== dto.orderId) {
        throw new Error(
          `Shipment ${dto.orderShipmentId} does not belong to order ${dto.orderId}`,
        );
      }

      // 4. Check if shipment is already cancelled
      if (shipment.status === ShipmentStatus.CANCELLED) {
        throw new Error(`Shipment ${dto.orderShipmentId} is already cancelled`);
      }

      // 5. Verify shipping provider is set
      const provider = shipment.shippingProvider;
      if (!provider) {
        throw new Error(
          `Shipping provider not found in shipment ${dto.orderShipmentId}`,
        );
      }

      // 6. Xử lý provider khác INTERNAL - chỉ update entity, không gọi API
      if (provider !== ShippingProvider.INTERNAL) {
        // 7. Get configId from shipment metadata (chỉ cần cho external providers)
        const configId = shipment.metadata?.configId;
        if (!configId) {
          throw new Error(`Config ID not found in shipment metadata`);
        }

        if (!shipment.trackingNumber) {
          throw new Error(`Tracking number not found in shipment`);
        }

        // 8. Build payload for provider với shopId từ shipment metadata
        const payload: CancelShipmentPayload = {
          orderId: order.id,
          trackingCode: shipment.trackingNumber,
          configId: configId,
          metadata: {
            shopId: shipment.metadata?.shopId,
          },
        };

        // 9. Get shipping provider and cancel shipment
        const shippingProvider =
          this.shippingFactory.getProviderByEnum(provider);
        if (!shippingProvider) {
          throw new Error(`Shipping provider ${provider} is not available`);
        }

        const cancelResult = await shippingProvider.cancelShipment(payload);

        if (!cancelResult.success) {
          throw new Error(
            `Failed to cancel shipment: ${JSON.stringify(cancelResult.raw)}`,
          );
        }
      }

      // 10. Update shipment status
      await shipmentRepo.update(dto.orderShipmentId, {
        status: ShipmentStatus.CANCELLED,
      });

      // 11. Update order status to CANCELLED and move currentShipment to lastShipment
      await orderRepo.update(dto.orderId, {
        currentShipmentId: null,
        lastShipmentId: shipment.id,
        orderStatus: OrderStatus.CANCELLED, // Khi confirm thì nhân viên kho có thể vận đơn nếu hủy vận đơn thì chuyển ngược lại thành CONFIRMED
      });

      // 12. Create history entry
      await historyRepo.save(
        historyRepo.create({
          shipmentId: shipment.id,
          action: ShipmentHistoryAction.CANCELLED,
          oldStatus: shipment.status,
          newStatus: ShipmentStatus.CANCELLED,
          description: formatShipmentHistoryMessage(
            ShipmentHistoryLogMessage.SHIPMENT_CANCELLED,
            { trackingNumber: shipment.trackingNumber },
          ),
          changes: {
            cancelledBy: userId,
            cancelledAt: new Date(),
            orderStatusUpdated: OrderStatus.CANCELLED,
          },
          changedBy: userId,
          source: ShipmentHistorySource.INTERNAL,
        }),
      );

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
