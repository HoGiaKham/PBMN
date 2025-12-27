import { Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { IntegrationConfigEntity } from "src/domains/integration-config/domain/entities/integration-config.entity";
import {
  OrderStatus,
  ShipmentHistorySource,
  ShippingMethod,
  ShippingProvider
} from "src/shared/enums/order.enums";
import { DataSource } from "typeorm";
import { OrderShipmentHistoryEntity } from "../../domain/entities/order-shipment-history.entity";
import { OrderShipmentItemEntity } from "../../domain/entities/order-shipment-item.entity";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderEntity } from "../../domain/entities/order.entity";
import { OrderItemEntity } from "../../domain/entities/order-item.entity";
import { CreateOrUpdateShipmentDto } from "../dto/create-or-update-shipment.dto";
import {
  ShipmentHistoryAction,
  ShipmentHistoryLogMessage,
} from "../utils/shipment-history-log-messages.utils";
import { mapOrDefault } from "src/shared/utils/map.util";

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
  ) { }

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

      // 4. Create or update shipment entity (KHÔNG gửi sang provider ở đây)
      // Việc gửi sang provider sẽ được xử lý bởi SendShipmentToProviderUseCase riêng


      // 5. Create or update shipment entity
      const shipmentData = {
        orderId: dto.orderId,
        trackingNumber: existingShipment?.trackingNumber || undefined,
        shippingProvider: dto.provider,
        shippingMethod: dto.shippingMethod || ShippingMethod.STANDARD,
        customer: dto.customer,
        pick: dto.pick,
        notes: dto.note,
        metadata: {
          configId: dto.configId || undefined,
          configName: config?.name || undefined,
          shopId: dto.providerMetadata?.shopId,
          codAmount: dto.codAmount,
          codFailedAmount: dto.codFailedAmount,
          isFreeShip: dto.isFreeShip,
          transport: dto.transport,
          pickOption: dto.pickOption,
          pickDate: dto.pickDate,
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

      // Load order items để map subtitle nếu có orderItemId (trong trường hợp có link)
      const orderItemRepo = manager.getRepository(OrderItemEntity);
      const orderItems = await orderItemRepo.find({
        where: { orderId: dto.orderId },
        select: ["id", "title", "subtitle"],
      });
      const orderItemMap = new Map(orderItems.map((oi) => [oi.id, oi]));

      // Tạo shipment items mới
      const shipmentItemsToCreate = dto.items.map((item) => {
        // Map subtitle từ DTO hoặc từ order item nếu có orderItemId (trong tương lai có thể có)
        const subtitle = mapOrDefault(item.subtitle, "");
        
        // Combine title + subtitle cho title của shipment item
        const combinedTitle = subtitle && subtitle.trim() !== "" ? `${item.title} - ${subtitle}` : item.title;

        return shipmentItemRepo.create({
          shipmentId: shipment.id,
          // Không có orderItemId trong DTO này vì nhân viên kho chỉ edit shipment items
          orderItemId: undefined,
          title: combinedTitle,
          subtitle: subtitle,
          quantity: item.quantity,
          price: item.price,
          weight: item.weight,
          length: item.length || 0,
          width: item.width || 0,
          height: item.height || 0,
          sku: item.sku,
          productId: item.productId,
          variantId: item.variantId,
        });
      });

      await shipmentItemRepo.save(shipmentItemsToCreate);

      // 8. Create history entry
      const action = isUpdate
        ? ShipmentHistoryAction.UPDATED
        : ShipmentHistoryAction.CREATED;
      const description = isUpdate
        ? ShipmentHistoryLogMessage.SHIPMENT_UPDATED_DRAFT
        : ShipmentHistoryLogMessage.SHIPMENT_CREATED_DRAFT;

      const historyEntry = historyRepo.create({
        shipmentId: shipment.id,
        action,
        oldStatus: existingShipment?.status,
        description,
        changes: {
          trackingNumber: existingShipment?.trackingNumber,
          provider: dto.provider,
          configId: dto.configId,
          shopId: dto.providerMetadata?.shopId,
          itemsCount: dto.items.length,
        },
        source: ShipmentHistorySource.INTERNAL,
      });

      await historyRepo.save(historyEntry);

      // 9. Update order's currentShipmentId (CHỈ update currentShipmentId, KHÔNG update order status)
      // Order status sẽ được update khi gửi sang provider
      await orderRepo.update(dto.orderId, {
        currentShipmentId: shipment.id,
      });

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
