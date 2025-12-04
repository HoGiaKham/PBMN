import { Injectable, Inject } from "@nestjs/common";
import { ShippingProviderFactory } from "src/application/shipping/factories/shipping-provider.factory";
import { ShippingMethod, OrderStatus, ShipmentStatus } from "src/shared/enums/order.enums";
import { OrderShipmentRepositoryToken, OrderShipmentHistoryRepositoryToken, IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderShipmentRepository } from "../../domain/repositories/order-shipment.repository.interface";
import { IOrderShipmentHistoryRepository } from "../../domain/repositories/order-shipment-history.repository.interface";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderRepository } from "../../domain/repositories/order.repository.interface";
import { IIntegrationConfigRepository } from "src/domains/integration-config/domain/repositories/integration-config.repository.interface";
import { CreateShipmentDto } from "../dto/create-shipment.dto";
import { CreateShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";

/**
 * Use-case để tạo vận đơn từ đơn hàng
 * Sử dụng ShippingProviderFactory để lấy provider phù hợp
 * Lưu thông tin vận đơn vào database
 */
@Injectable()
export class CreateShipmentUseCase {
  constructor(
    @Inject(ShippingProviderFactory)
    private readonly shippingFactory: ShippingProviderFactory,
    @Inject(OrderShipmentRepositoryToken)
    private readonly shipmentRepository: IOrderShipmentRepository,
    @Inject(OrderShipmentHistoryRepositoryToken)
    private readonly historyRepository: IOrderShipmentHistoryRepository,
    @Inject(OrderRepositoryToken)
    private readonly orderRepository: IOrderRepository,
    @Inject(IntegrationConfigRepositoryToken)
    private readonly integrationConfigRepository: IIntegrationConfigRepository,
  ) { }

  /**
   * Map CreateShipmentDto sang CreateShipmentPayload
   */
  private mapDtoToPayload(dto: CreateShipmentDto): CreateShipmentPayload {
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


  async execute(userId: string, dto: CreateShipmentDto): Promise<OrderShipmentEntity> {
    // 1. Verify order exists
    const order = await this.orderRepository.findById(dto.orderId);
    if (!order) {
      throw new Error(`Order with id ${dto.orderId} not found`);
    }

    // 2. Get integration config for metadata
    const config = await this.integrationConfigRepository.findById(dto.configId);

    // 3. Map DTO to Payload
    const payload = this.mapDtoToPayload(dto);

    // 4. Get shipping provider and create shipment
    // Provider sẽ tự xử lý address mapping
    const shippingProvider = this.shippingFactory.getProviderByEnum(dto.provider);
    const shipmentResult = await shippingProvider.createShipment(payload);

    // 5. Create shipment entity
    const shipment = await this.shipmentRepository.create({
      orderId: dto.orderId,
      trackingNumber: shipmentResult.trackingCode,
      shippingProvider: dto.provider,
      shippingMethod: dto.shippingMethod || ShippingMethod.STANDARD,
      status: ShipmentStatus.PENDING,
      createdBy: userId,
      customer: dto.customer,
      pick: dto.pick,
      notes: dto.note,
      statusTimeline: {
        statusUpdatedAt: new Date(),
      },
      metadata: {
        configId: dto.configId,
        configName: config?.name,
        shopId: dto.providerMetadata?.shopId,
        serviceTypeId: dto.providerMetadata?.serviceTypeId,
      },
    });

    // 6. Create history entry
    await this.historyRepository.create({
      shipmentId: shipment.id,
      action: "created",
      newStatus: ShipmentStatus.PENDING,
      description: `Vận đơn được tạo với mã ${shipmentResult.trackingCode}`,
      changes: {
        trackingNumber: shipmentResult.trackingCode,
        provider: dto.provider,
        configId: dto.configId,
        shopId: dto.providerMetadata?.shopId,
        fee: shipmentResult.fee,
      },
      source: "api",
    });

    // 7. Update order's currentShipmentId and status to PENDING_SHIPMENT
    await this.orderRepository.update(dto.orderId, { 
      currentShipmentId: shipment.id,
      lastShipmentId: null, // Clear lastShipment khi tạo shipment mới
      orderStatus: OrderStatus.PENDING_SHIPMENT,
      statusTimeline: {
        ...order.statusTimeline,
        statusUpdatedAt: new Date(),
      },
    });

    return shipment;
  }
}

