import { Injectable, Inject } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { ShippingProviderFactory } from "src/application/shipping/factories/shipping-provider.factory";
import {
  ShippingMethod,
  OrderStatus,
  ShipmentStatus,
  ShippingProvider,
  ShipmentHistorySource,
} from "src/shared/enums/order.enums";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderShipmentItemEntity } from "../../domain/entities/order-shipment-item.entity";
import { OrderShipmentHistoryEntity } from "../../domain/entities/order-shipment-history.entity";
import { OrderEntity } from "../../domain/entities/order.entity";
import { IntegrationConfigEntity } from "src/domains/integration-config/domain/entities/integration-config.entity";
import { CreateOrUpdateShipmentDto } from "../dto/create-or-update-shipment.dto";
import { CreateShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";
import {
  ShipmentHistoryAction,
  ShipmentHistoryLogMessage,
  formatShipmentHistoryMessage,
} from "../utils/shipment-history-log-messages.utils";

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
  ) {}

  /**
   * Map CreateOrUpdateShipmentDto sang CreateShipmentPayload
   */
  private mapDtoToPayload(
    dto: CreateOrUpdateShipmentDto,
  ): CreateShipmentPayload {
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

  async execute(
    userId: string,
    dto: CreateOrUpdateShipmentDto,
  ): Promise<OrderShipmentEntity> {
    return this.dataSource.transaction(async (manager) => {
      const orderRepo = manager.getRepository(OrderEntity);
      const shipmentRepo = manager.getRepository(OrderShipmentEntity);
      const shipmentItemRepo = manager.getRepository(OrderShipmentItemEntity);
      const historyRepo = manager.getRepository(OrderShipmentHistoryEntity);
      const configRepo = manager.getRepository(IntegrationConfigEntity);

      // 1. Verify order exists
      const order = await orderRepo.findOne({ where: { id: dto.orderId } });
      if (!order) {
        throw new Error(`Order with id ${dto.orderId} not found`);
      }

      if (
        order.orderStatus !== OrderStatus.CONFIRMED &&
        order.orderStatus !== OrderStatus.CANCELLED
      ) {
        throw new Error(`Order with id ${dto.orderId} is not confirmed or new`);
      }

      // 2. Get integration config (không cần cho INTERNAL)
      let config: IntegrationConfigEntity | null = null;
      if (dto.provider !== ShippingProvider.INTERNAL) {
        if (!dto.configId) {
          throw new Error(`Config ID is required for provider ${dto.provider}`);
        }
        config = await configRepo.findOne({ where: { id: dto.configId } });
        if (!config) {
          throw new Error(
            `Integration config with id ${dto.configId} not found`,
          );
        }
      }

      // 3. Check if update or create
      const isUpdate = !!dto.shipmentId;
      let existingShipment: OrderShipmentEntity | null = null;

      if (isUpdate) {
        existingShipment = await shipmentRepo.findOne({
          where: { id: dto.shipmentId! },
        });
        if (!existingShipment) {
          throw new Error(`Shipment with id ${dto.shipmentId} not found`);
        }

        //   // Cancel old shipment if it has tracking number and we're sending to provider
        //   if (dto.isSendProvider && existingShipment.trackingNumber && existingShipment.shippingProvider) {
        //     try {
        //       const shippingProvider = this.shippingFactory.getProviderByEnum(existingShipment.shippingProvider);
        //       await shippingProvider.cancelShipment({
        //         trackingCode: existingShipment.trackingNumber,
        //         configId: existingShipment.metadata?.configId || dto.configId,
        //         metadata: existingShipment.metadata,
        //       });
        //     } catch (error) {
        //       console.error("Failed to cancel old shipment:", error);
        //     }
        //   }
      }

      // 4. Map DTO to Payload (for future use when sending to provider)
      // const payload = this.mapDtoToPayload(dto);

      // 5. Send to provider if flag is set (skip cho INTERNAL)
      let shipmentResult: { trackingCode: string; fee?: number } | null = null;
      let finalStatus = ShipmentStatus.DRAFT;

      if (dto.isSendProvider && dto.provider !== ShippingProvider.INTERNAL) {
        const shippingProvider = this.shippingFactory.getProviderByEnum(
          dto.provider,
        );
        if (!shippingProvider) {
          throw new Error(`Shipping provider ${dto.provider} is not available`);
        }
        const payload = this.mapDtoToPayload(dto);
        shipmentResult = await shippingProvider.createShipment(payload);
        finalStatus = ShipmentStatus.PENDING;
      } else if (dto.provider === ShippingProvider.INTERNAL) {
        // INTERNAL không cần gửi sang provider, status mặc định là DRAFT
        finalStatus = ShipmentStatus.DRAFT;
      }

      // 6. Create or update shipment entity
      const shipmentData = {
        orderId: dto.orderId,
        trackingNumber:
          shipmentResult?.trackingCode ||
          existingShipment?.trackingNumber ||
          undefined,
        shippingProvider: dto.provider,
        shippingMethod: dto.shippingMethod || ShippingMethod.STANDARD,
        status: finalStatus,
        customer: dto.customer,
        pick: dto.pick,
        notes: dto.note,
        metadata: {
          configId: dto.configId || undefined,
          configName: config?.name || undefined,
          shopId: dto.providerMetadata?.shopId,
        },
        needCheck: false,
      };

      let shipment: OrderShipmentEntity;

      if (isUpdate) {
        await shipmentRepo.update(dto.shipmentId!, shipmentData);
        const updatedShipment = await shipmentRepo.findOne({
          where: { id: dto.shipmentId! },
        });
        if (!updatedShipment) {
          throw new Error(
            `Shipment with id ${dto.shipmentId} not found after update`,
          );
        }
        shipment = updatedShipment;
      } else {
        const newShipment = shipmentRepo.create({
          ...shipmentData,
          createdBy: userId,
        });
        shipment = await shipmentRepo.save(newShipment);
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
          orderItemId: undefined,
          title: item.title,
          quantity: item.quantity,
          price: item.price,
          weight: item.weight,
          length: item.length || 0,
          width: item.width || 0,
          height: item.height || 0,
          sku: item.sku,
        });
      });

      await shipmentItemRepo.save(shipmentItemsToCreate);

      // 8. Create history entry
      const action = isUpdate
        ? ShipmentHistoryAction.UPDATED
        : ShipmentHistoryAction.CREATED;
      let description: string;

      if (dto.isSendProvider && shipmentResult?.trackingCode) {
        description = isUpdate
          ? formatShipmentHistoryMessage(
              ShipmentHistoryLogMessage.SHIPMENT_UPDATED_AND_SENT,
              {
                trackingCode: shipmentResult.trackingCode,
              },
            )
          : formatShipmentHistoryMessage(
              ShipmentHistoryLogMessage.SHIPMENT_CREATED_AND_SENT,
              {
                trackingCode: shipmentResult.trackingCode,
              },
            );
      } else {
        description = isUpdate
          ? ShipmentHistoryLogMessage.SHIPMENT_UPDATED_DRAFT
          : ShipmentHistoryLogMessage.SHIPMENT_CREATED_DRAFT;
      }

      const historyEntry = historyRepo.create({
        shipmentId: shipment.id,
        action,
        oldStatus: existingShipment?.status,
        newStatus: finalStatus,
        description,
        changes: {
          trackingNumber:
            shipmentResult?.trackingCode || existingShipment?.trackingNumber,
          provider: dto.provider,
          configId: dto.configId,
          shopId: dto.providerMetadata?.shopId,
          fee: shipmentResult?.fee,
          isSendProvider: dto.isSendProvider,
          itemsCount: dto.items.length,
        },
        source: ShipmentHistorySource.INTERNAL,
      });
      await historyRepo.save(historyEntry);

      // 9. Update order's currentShipmentId and status (CHỈ update status, KHÔNG update order items)
      const orderUpdates: any = {
        currentShipmentId: shipment.id,
        orderStatus: OrderStatus.CONFIRMED, // trả về trạng thái confirm gốc
      };

      if (dto.isSendProvider) {
        // Nếu gửi sang provider, update order status
        // Khi order status là CONFIRMED hoặc CANCELLED → chuyển sang PENDING_SHIPMENT
        if (
          order.orderStatus === OrderStatus.CONFIRMED ||
          order.orderStatus === OrderStatus.CANCELLED
        ) {
          orderUpdates.orderStatus = OrderStatus.PENDING_SHIPMENT;
        }
      }

      await orderRepo.update(dto.orderId, orderUpdates);

      // 10. Return shipment with items
      const shipmentWithItems = await shipmentRepo.findOne({
        where: { id: shipment.id },
        relations: ["items"],
      });
      if (!shipmentWithItems) {
        throw new Error(
          `Shipment with id ${shipment.id} not found after creation`,
        );
      }

      return shipmentWithItems;
    });
  }
}
