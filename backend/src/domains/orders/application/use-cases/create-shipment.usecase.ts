import { Injectable, Inject } from "@nestjs/common";
import { ShippingProviderFactory } from "src/application/shipping/factories/shipping-provider.factory";
import { ShippingMethod } from "src/shared/enums/order.enums";
import { OrderShipmentRepositoryToken, OrderShipmentHistoryRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderShipmentRepository } from "../../domain/repositories/order-shipment.repository.interface";
import { IOrderShipmentHistoryRepository } from "../../domain/repositories/order-shipment-history.repository.interface";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderRepository } from "../../domain/repositories/order.repository.interface";
import { CreateShipmentDto } from "../dto/create-shipment.dto";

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
    // Config sẽ được adapter tự động tìm từ configId trong payload
    const shippingProvider = this.shippingFactory.getProviderByEnum(dto.provider);
    const shipmentResult = await shippingProvider.createShipment({
      ...dto.payload,
      configId: dto.configId,
    });

    // 4. Create shipment entity
    const shipment = await this.shipmentRepository.create({
      orderId: dto.orderId,
      trackingNumber: shipmentResult.trackingCode,
      shippingProvider: dto.provider,
      shippingMethod: dto.shippingMethod || ShippingMethod.STANDARD,
      status: "pending",
      // Lưu shippingAddress theo structured schema (ID-based)
      // Ưu tiên lấy từ Order, fallback sang payload (address text)
      shippingAddress: {
        address: dto.payload.customer?.address || order.shippingAddressLine || "",
        provinceId: order.shippingProvinceId,
        districtId: order.shippingDistrictId,
        wardId: order.shippingWardId,
        country: order.shippingCountry || "VN",
        recipientName: dto.payload.customer?.name || order.customer?.name || "",
        recipientPhone: dto.payload.customer?.phone || order.customerPhone || "",
      },
      shippedAt: new Date(),
        statusTimeline: {
          statusUpdatedAt: new Date(),
        },
      metadata: {
        fee: shipmentResult.fee,
        raw: shipmentResult.raw,
      },
    });

    // 5. Create history entry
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

