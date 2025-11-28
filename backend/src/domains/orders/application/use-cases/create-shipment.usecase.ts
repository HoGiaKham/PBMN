import { Injectable, Inject } from "@nestjs/common";
import { ShippingProviderFactory } from "src/application/shipping/factories/shipping-provider.factory";
import { CreateShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";
import { ShippingProvider, ShippingMethod } from "src/shared/enums/order.enums";
import { OrderShipmentRepositoryToken, OrderShipmentHistoryRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderShipmentRepository } from "../../domain/repositories/order-shipment.repository.interface";
import { IOrderShipmentHistoryRepository } from "../../domain/repositories/order-shipment-history.repository.interface";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderRepository } from "../../domain/repositories/order.repository.interface";

export interface CreateShipmentDto {
  orderId: string;
  provider: ShippingProvider;
  shippingMethod?: ShippingMethod;
  payload: CreateShipmentPayload;
}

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
  ) {}

  async execute(dto: CreateShipmentDto): Promise<OrderShipmentEntity> {
    // 1. Verify order exists
    const order = await this.orderRepository.findById(dto.orderId);
    if (!order) {
      throw new Error(`Order with id ${dto.orderId} not found`);
    }

    // 2. Get shipping provider and create shipment
    const shippingProvider = this.shippingFactory.getProviderByEnum(dto.provider);
    const shipmentResult = await shippingProvider.createShipment(dto.payload);

    // 3. Create shipment entity
    const shipment = await this.shipmentRepository.create({
      orderId: dto.orderId,
      trackingNumber: shipmentResult.trackingCode,
      shippingProvider: dto.provider,
      shippingMethod: dto.shippingMethod || ShippingMethod.STANDARD,
      status: "pending",
      shippingAddress: dto.payload.customer
        ? {
            address: dto.payload.customer.address,
            city: dto.payload.customer.province,
            state: dto.payload.customer.district,
            postalCode: dto.payload.customer.ward,
            recipientName: dto.payload.customer.name,
            recipientPhone: dto.payload.customer.phone,
          }
        : undefined,
      shippedAt: new Date(),
      metadata: {
        fee: shipmentResult.fee,
        raw: shipmentResult.raw,
      },
    });

    // 4. Create history entry
    await this.historyRepository.create({
      shipmentId: shipment.id,
      action: "created",
      newStatus: "pending",
      description: `Vận đơn được tạo với mã ${shipmentResult.trackingCode}`,
      changes: {
        trackingNumber: shipmentResult.trackingCode,
        provider: dto.provider,
        fee: shipmentResult.fee,
      },
      source: "api",
    });

    return shipment;
  }
}

