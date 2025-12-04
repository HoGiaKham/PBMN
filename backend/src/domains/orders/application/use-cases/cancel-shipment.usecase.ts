import { Injectable, Inject } from "@nestjs/common";
import { ShippingProviderFactory } from "src/application/shipping/factories/shipping-provider.factory";
import { 
  OrderShipmentRepositoryToken, 
  OrderShipmentHistoryRepositoryToken,
  OrderRepositoryToken 
} from "src/shared/tokens/di.tokens";
import { IOrderShipmentRepository } from "../../domain/repositories/order-shipment.repository.interface";
import { IOrderShipmentHistoryRepository } from "../../domain/repositories/order-shipment-history.repository.interface";
import { IOrderRepository } from "../../domain/repositories/order.repository.interface";
import { CancelShipmentDto } from "../dto/cancel-shipment.dto";
import { CancelShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderStatus, ShipmentStatus } from "src/shared/enums/order.enums";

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
    @Inject(OrderShipmentRepositoryToken)
    private readonly shipmentRepository: IOrderShipmentRepository,
    @Inject(OrderShipmentHistoryRepositoryToken)
    private readonly historyRepository: IOrderShipmentHistoryRepository,
    @Inject(OrderRepositoryToken)
    private readonly orderRepository: IOrderRepository,
  ) { }

  async execute(userId: string, dto: CancelShipmentDto): Promise<OrderShipmentEntity> {
    // 1. Verify order exists
    const order = await this.orderRepository.findById(dto.orderId);
    if (!order) {
      throw new Error(`Order with id ${dto.orderId} not found`);
    }

    // 2. Get shipment to get trackingNumber and configId
    const shipment = await this.shipmentRepository.findById(dto.orderShipmentId);
    if (!shipment) {
      throw new Error(`Shipment with id ${dto.orderShipmentId} not found`);
    }

    // 3. Verify shipment belongs to order
    if (shipment.orderId !== dto.orderId) {
      throw new Error(`Shipment ${dto.orderShipmentId} does not belong to order ${dto.orderId}`);
    }

    // 4. Check if shipment is already cancelled
    if (shipment.status === ShipmentStatus.CANCELLED) {
      throw new Error(`Shipment ${dto.orderShipmentId} is already cancelled`);
    }

    // 5. Verify shipping provider is set
    const provider = shipment.shippingProvider;
    if (!provider) {
      throw new Error(`Shipping provider not found in shipment ${dto.orderShipmentId}`);
    }

    // 6. Get configId from shipment metadata
    const configId = shipment.metadata?.configId;
    if (!configId) {
      throw new Error(`Config ID not found in shipment metadata`);
    }

    // 7. Build payload for provider với shopId từ shipment metadata
    const payload: CancelShipmentPayload = {
      trackingCode: shipment.trackingNumber,
      configId: configId,
      metadata: {
        shopId: shipment.metadata?.shopId,
      },
    };

    // 8. Get shipping provider and cancel shipment
    const shippingProvider = this.shippingFactory.getProviderByEnum(provider);
    const cancelResult = await shippingProvider.cancelShipment(payload);

    if (!cancelResult.success) {
      throw new Error(`Failed to cancel shipment: ${JSON.stringify(cancelResult.raw)}`);
    }

    // 9. Update shipment status
    const updatedShipment = await this.shipmentRepository.update(dto.orderShipmentId, {
      status: ShipmentStatus.CANCELLED,
      statusTimeline: {
        ...shipment.statusTimeline,
        statusUpdatedAt: new Date(),
        cancelledAt: new Date(),
      },
    });

    // 10. Update order status to CANCELLED and move currentShipment to lastShipment
    await this.orderRepository.update(dto.orderId, {
      orderStatus: OrderStatus.CANCELLED,
      currentShipmentId: null, // Clear current shipment
      lastShipmentId: shipment.id, // Move to last shipment để hiển thị trên table
      statusTimeline: {
        ...order.statusTimeline,
        statusUpdatedAt: new Date(),
        cancelledAt: new Date(),
      },
    });

    // 11. Create history entry
    await this.historyRepository.create({
      shipmentId: shipment.id,
      action: "cancelled",
      oldStatus: shipment.status,
      newStatus: ShipmentStatus.CANCELLED,
      description: `Vận đơn ${shipment.trackingNumber} đã được hủy`,
      changes: {
        cancelledBy: userId,
        cancelledAt: new Date(),
        orderStatusUpdated: OrderStatus.CANCELLED,
      },
      source: "api",
    });

    return updatedShipment;
  }
}

