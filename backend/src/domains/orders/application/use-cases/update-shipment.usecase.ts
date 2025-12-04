import { Injectable, Inject } from "@nestjs/common";
import { ShippingProviderFactory } from "src/application/shipping/factories/shipping-provider.factory";
import { OrderShipmentRepositoryToken, OrderShipmentHistoryRepositoryToken, IntegrationConfigRepositoryToken, OrderItemRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderShipmentRepository } from "../../domain/repositories/order-shipment.repository.interface";
import { IOrderShipmentHistoryRepository } from "../../domain/repositories/order-shipment-history.repository.interface";
import { IOrderItemRepository } from "../../domain/repositories/order-item.repository.interface";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderRepository } from "../../domain/repositories/order.repository.interface";
import { IIntegrationConfigRepository } from "src/domains/integration-config/domain/repositories/integration-config.repository.interface";
import { UpdateShipmentDto } from "../dto/update-shipment.dto";
import { CreateShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";
import { OrderStatus, ShipmentStatus } from "src/shared/enums/order.enums";

/**
 * Use-case để update vận đơn và order items
 * Cancel shipment cũ và tạo shipment mới với thông tin cập nhật
 */
@Injectable()
export class UpdateShipmentUseCase {
  constructor(
    @Inject(ShippingProviderFactory)
    private readonly shippingFactory: ShippingProviderFactory,
    @Inject(OrderShipmentRepositoryToken)
    private readonly shipmentRepository: IOrderShipmentRepository,
    @Inject(OrderShipmentHistoryRepositoryToken)
    private readonly historyRepository: IOrderShipmentHistoryRepository,
    @Inject(OrderRepositoryToken)
    private readonly orderRepository: IOrderRepository,
    @Inject(OrderItemRepositoryToken)
    private readonly orderItemRepository: IOrderItemRepository,
    @Inject(IntegrationConfigRepositoryToken)
    private readonly integrationConfigRepository: IIntegrationConfigRepository,
  ) {}

  /**
   * Map UpdateShipmentDto sang CreateShipmentPayload
   */
  private mapDtoToPayload(dto: UpdateShipmentDto): CreateShipmentPayload {
    return {
      orderId: dto.orderId,
      items: dto.items,
      customer: dto.customer,
      pick: dto.pick,
      // COD amounts - top level fields (common for all providers)
      codAmount: dto.codAmount,
      codFailedAmount: dto.codFailedAmount,
      isFreeShip: dto.isFreeShip,
      transport: dto.transport,
      pickOption: dto.pickOption,
      pickDate: dto.pickDate,
      note: dto.note,
      // Provider metadata (shopId, serviceTypeId, token, etc - provider specific)
      providerMetadata: dto.providerMetadata,
      configId: dto.configId,
    };
  }

  async execute(userId: string, dto: UpdateShipmentDto): Promise<OrderShipmentEntity> {
    // 1. Verify shipment exists
    const existingShipment = await this.shipmentRepository.findById(dto.shipmentId);
    if (!existingShipment) {
      throw new Error(`Shipment with id ${dto.shipmentId} not found`);
    }

    // 2. Verify order exists
    const order = await this.orderRepository.findById(dto.orderId);
    if (!order) {
      throw new Error(`Order with id ${dto.orderId} not found`);
    }

    // 3. Get integration config for metadata
    const config = await this.integrationConfigRepository.findById(dto.configId);
    if (!config) {
      throw new Error(`Integration config with id ${dto.configId} not found`);
    }

    // 4. Cancel old shipment if it has tracking number
    if (existingShipment.trackingNumber && existingShipment.shippingProvider) {
      try {
        const shippingProvider = this.shippingFactory.getProviderByEnum(existingShipment.shippingProvider);
        await shippingProvider.cancelShipment({
          trackingCode: existingShipment.trackingNumber,
          configId: existingShipment.metadata?.configId || dto.configId,
          metadata: existingShipment.metadata,
        });
      } catch (error) {
        console.error("Failed to cancel old shipment:", error);
        // Continue even if cancel fails - we still want to create new shipment
      }
    }

    // 5. Map DTO to Payload
    const payload = this.mapDtoToPayload(dto);

    // 6. Get shipping provider and create new shipment
    const shippingProvider = this.shippingFactory.getProviderByEnum(dto.provider);
    const shipmentResult = await shippingProvider.createShipment(payload);

    // 7. Calculate totals from items
    const subtotal = dto.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const totalWeight = dto.items.reduce((sum, item) => sum + (item.weight * item.quantity), 0);
    
    // Calculate total amount (subtotal + shippingFee + tax - discount)
    const totalAmount = subtotal + (order.shippingFee || 0) + (order.tax || 0) - (order.discount || 0);

    // 8. Update shipment entity with new tracking number and data from provider
    const updatedShipment = await this.shipmentRepository.update(dto.shipmentId, {
      trackingNumber: shipmentResult.trackingCode,
      shippingProvider: dto.provider,
      shippingMethod: dto.shippingMethod || existingShipment.shippingMethod,
      status: ShipmentStatus.PENDING,
      customer: dto.customer,
      pick: dto.pick,
      notes: dto.note,
      statusTimeline: {
        statusUpdatedAt: new Date(),
      },
      metadata: {
        configId: dto.configId,
        configName: config.name,
        shopId: dto.providerMetadata?.shopId,
        serviceTypeId: dto.providerMetadata?.serviceTypeId,
      },
    });

    // 9. Update order items (price, quantity, weight, dimensions)
    for (const itemDto of dto.items) {
      const existingItem = order.items.find(item => item.id === itemDto.id);
      if (existingItem) {
        // Update existing item
        await this.orderItemRepository.update(itemDto.id, {
          title: itemDto.title,
          quantity: itemDto.quantity,
          price: itemDto.price,
          total: itemDto.total,
          weight: itemDto.weight,
          length: itemDto.length,
          width: itemDto.width,
          height: itemDto.height,
          sku: itemDto.sku,
        });
      }
    }

    // 10. Update order totals, link to new shipment and update status
    await this.orderRepository.update(dto.orderId, {
      subtotal,
      totalAmount,
      totalWeight,
      shippingFee: shipmentResult.fee,
      customerPhone: dto.customer?.phone || order.customerPhone,
      shippingAddressLine: dto.customer?.address || order.shippingAddressLine,
      currentShipmentId: dto.shipmentId, // Keep same shipment ID
      orderStatus: OrderStatus.PENDING_SHIPMENT, // Update to PENDING_SHIPMENT after creating new shipment
      statusTimeline: {
        ...order.statusTimeline,
        statusUpdatedAt: new Date(),
      },
    });

    // 11. Create history entry for cancellation (if old shipment existed)
    if (existingShipment.trackingNumber) {
      await this.historyRepository.create({
        shipmentId: dto.shipmentId,
        action: "cancelled",
        oldStatus: existingShipment.status,
        newStatus: ShipmentStatus.CANCELLED,
        description: `Vận đơn cũ ${existingShipment.trackingNumber} bị hủy để cập nhật`,
        source: "api",
      });
    }

    // 12. Create history entry for new shipment
    await this.historyRepository.create({
      shipmentId: dto.shipmentId,
      action: "updated",
      oldStatus: existingShipment.status,
      newStatus: ShipmentStatus.PENDING,
      description: `Vận đơn mới ${shipmentResult.trackingCode} được tạo bởi user ${userId}`,
      changes: {
        oldTrackingNumber: existingShipment.trackingNumber,
        newTrackingNumber: shipmentResult.trackingCode,
        items: dto.items.length,
        totalAmount,
        totalWeight,
        configId: dto.configId,
        shopId: dto.providerMetadata?.shopId,
        orderStatusUpdated: OrderStatus.PENDING_SHIPMENT,
      },
      source: "api",
    });

    return updatedShipment;
  }
}

