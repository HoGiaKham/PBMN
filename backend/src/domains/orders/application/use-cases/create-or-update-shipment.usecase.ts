import { Injectable, Inject } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { ShippingProviderFactory } from "src/application/shipping/factories/shipping-provider.factory";
import { ShippingMethod, OrderStatus, ShipmentStatus } from "src/shared/enums/order.enums";
import { OrderShipmentRepositoryToken, OrderShipmentHistoryRepositoryToken, IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderShipmentRepository } from "../../domain/repositories/order-shipment.repository.interface";
import { IOrderShipmentHistoryRepository } from "../../domain/repositories/order-shipment-history.repository.interface";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderShipmentItemEntity } from "../../domain/entities/order-shipment-item.entity";
import { OrderRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderRepository } from "../../domain/repositories/order.repository.interface";
import { IIntegrationConfigRepository } from "src/domains/integration-config/domain/repositories/integration-config.repository.interface";
import { CreateOrUpdateShipmentDto } from "../dto/create-or-update-shipment.dto";
import { CreateShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";

/**
 * Use-case để tạo hoặc cập nhật vận đơn
 * Nếu có shipmentId thì update, không có thì create
 * Nếu isSendProvider = true thì gửi sang provider ngay
 */
@Injectable()
export class CreateOrUpdateShipmentUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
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
  ) {}

  /**
   * Map CreateOrUpdateShipmentDto sang CreateShipmentPayload
   */
  private mapDtoToPayload(dto: CreateOrUpdateShipmentDto): CreateShipmentPayload {
    return {
      orderId: dto.orderId,
      items: dto.items,
      customer: dto.customer,
      pick: dto.pick,
      codAmount: dto.codAmount,
      codFailedAmount: dto.codFailedAmount,
      isFreeShip: dto.isFreeShip,
      transport: dto.transport,
      pickOption: dto.pickOption,
      pickDate: dto.pickDate,
      note: dto.note,
      providerMetadata: dto.providerMetadata,
      configId: dto.configId,
    };
  }

  async execute(userId: string, dto: CreateOrUpdateShipmentDto): Promise<OrderShipmentEntity> {
    return this.dataSource.transaction(async (manager) => {
      const shipmentRepo = manager.getRepository(OrderShipmentEntity);
      const shipmentItemRepo = manager.getRepository(OrderShipmentItemEntity);

      // 1. Verify order exists
      const order = await this.orderRepository.findById(dto.orderId);
      if (!order) {
        throw new Error(`Order with id ${dto.orderId} not found`);
      }

      // 2. Get integration config
      const config = await this.integrationConfigRepository.findById(dto.configId);
      if (!config) {
        throw new Error(`Integration config with id ${dto.configId} not found`);
      }

      // 3. Check if update or create
      const isUpdate = !!dto.shipmentId;
      let existingShipment: OrderShipmentEntity | null = null;

      if (isUpdate) {
        existingShipment = await this.shipmentRepository.findById(dto.shipmentId!);
        if (!existingShipment) {
          throw new Error(`Shipment with id ${dto.shipmentId} not found`);
        }

        // Cancel old shipment if it has tracking number and we're sending to provider
        if (dto.isSendProvider && existingShipment.trackingNumber && existingShipment.shippingProvider) {
          try {
            const shippingProvider = this.shippingFactory.getProviderByEnum(existingShipment.shippingProvider);
            await shippingProvider.cancelShipment({
              trackingCode: existingShipment.trackingNumber,
              configId: existingShipment.metadata?.configId || dto.configId,
              metadata: existingShipment.metadata,
            });
          } catch (error) {
            console.error("Failed to cancel old shipment:", error);
          }
        }
      }

      // 4. Map DTO to Payload
      const payload = this.mapDtoToPayload(dto);

      // 5. Send to provider if flag is set
      let shipmentResult: { trackingCode: string; fee?: number } | null = null;
      let finalStatus = ShipmentStatus.DRAFT;

      if (dto.isSendProvider) {
        const shippingProvider = this.shippingFactory.getProviderByEnum(dto.provider);
        shipmentResult = await shippingProvider.createShipment(payload);
        finalStatus = ShipmentStatus.PENDING;
      }

      // 6. Create or update shipment entity
      const shipmentData = {
        orderId: dto.orderId,
        trackingNumber: shipmentResult?.trackingCode || existingShipment?.trackingNumber || null,
        shippingProvider: dto.provider,
        shippingMethod: dto.shippingMethod || ShippingMethod.STANDARD,
        status: finalStatus,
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
      };

      let shipment: OrderShipmentEntity;

      if (isUpdate) {
        shipment = await this.shipmentRepository.update(dto.shipmentId!, shipmentData);
      } else {
        shipment = await this.shipmentRepository.create({
          ...shipmentData,
          createdBy: userId,
        });
      }

      // 7. Create or update shipment items (KHÔNG update order items)
      // Xóa shipment items cũ nếu update
      if (isUpdate) {
        await shipmentItemRepo.delete({ shipmentId: shipment.id });
      }

      // Tạo shipment items mới
      const shipmentItemsToCreate = dto.items.map((item) => {
        return shipmentItemRepo.create({
          shipmentId: shipment.id,
          // Không có orderItemId trong DTO này vì nhân viên kho chỉ edit shipment items
          orderItemId: null,
          title: item.title,
          quantity: item.quantity,
          price: item.price,
          total: item.total,
          weight: item.weight,
          length: item.length || 0,
          width: item.width || 0,
          height: item.height || 0,
          sku: item.sku,
        });
      });

      await shipmentItemRepo.save(shipmentItemsToCreate);

      // 8. Create history entry
      await this.historyRepository.create({
        shipmentId: shipment.id,
        action: isUpdate ? "updated" : "created",
        oldStatus: existingShipment?.status,
        newStatus: finalStatus,
        description: dto.isSendProvider
          ? `Vận đơn ${isUpdate ? "được cập nhật" : "được tạo"} và gửi sang provider với mã ${shipmentResult?.trackingCode}`
          : `Vận đơn ${isUpdate ? "được cập nhật" : "được tạo"} ở trạng thái DRAFT`,
        changes: {
          trackingNumber: shipmentResult?.trackingCode || existingShipment?.trackingNumber,
          provider: dto.provider,
          configId: dto.configId,
          shopId: dto.providerMetadata?.shopId,
          fee: shipmentResult?.fee,
          isSendProvider: dto.isSendProvider,
          itemsCount: dto.items.length,
        },
        source: "api",
      });

      // 9. Update order's currentShipmentId and status (CHỈ update status, KHÔNG update order items)
      const orderUpdates: any = {
        currentShipmentId: shipment.id,
      };

      if (dto.isSendProvider) {
        // Nếu gửi sang provider, update order status
        // Khi order status là CONFIRMED → chuyển sang PENDING_SHIPMENT
        if (order.orderStatus === OrderStatus.CONFIRMED) {
          orderUpdates.orderStatus = OrderStatus.PENDING_SHIPMENT;
        }
        // Nếu order status là PENDING_SHIPMENT hoặc khác, giữ nguyên
        orderUpdates.statusTimeline = {
          ...order.statusTimeline,
          statusUpdatedAt: new Date(),
        };
      }

      await this.orderRepository.update(dto.orderId, orderUpdates);

      // 10. Return shipment with items
      const shipmentWithItems = await this.shipmentRepository.findById(shipment.id);
      if (!shipmentWithItems) {
        throw new Error(`Shipment with id ${shipment.id} not found after creation`);
      }

      return shipmentWithItems;
    });
  }
}

