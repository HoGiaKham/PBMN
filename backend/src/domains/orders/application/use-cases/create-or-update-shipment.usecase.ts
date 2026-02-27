import { Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { IntegrationConfigEntity } from "src/domains/integration-config/domain/entities/integration-config.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import {
  OrderStatus,
  ShipmentHistorySource,
  ShipmentStatus,
  ShippingMethod,
  ShippingProvider
} from "src/shared/enums/order.enums";
import { mapOrDefault } from "src/shared/utils/map.util";
import { DataSource } from "typeorm";
import { OrderShipmentHistoryEntity } from "../../domain/entities/order-shipment-history.entity";
import { OrderShipmentItemEntity } from "../../domain/entities/order-shipment-item.entity";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderEntity } from "../../domain/entities/order.entity";
import { CreateOrUpdateShipmentDto } from "../dto/create-or-update-shipment.dto";
import {
  ShipmentHistoryAction,
  formatShipmentChangesForCreate,
  formatShipmentChanges,
} from "../utils/history-log-messages.utils";
import { CreateStockOutFromShipmentUseCase } from "../../../inventory/application/use-cases/create-stock-out-from-shipment.usecase";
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
    private readonly createStockOutUseCase: CreateStockOutFromShipmentUseCase,
  ) { }

  async execute(
    user: User,
    dto: CreateOrUpdateShipmentDto,
  ): Promise<OrderShipmentEntity> {

    // --- [START DEBUG LOGS] ---
    console.log("🔥 [DEBUG BE] Full DTO received:", JSON.stringify(dto, null, 2));
    console.log("🔥 [DEBUG BE] providerMetadata:", JSON.stringify(dto.providerMetadata, null, 2));
    console.log("🔥 [DEBUG BE] warehouseId extracted:", dto.providerMetadata?.warehouseId);
    // --- [END DEBUG LOGS] ---
    
    const userId = user.id;
    const userName = user.username;
    const userFullName = user.fullName;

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
        codAmount: dto.codAmount,
        metadata: {
          configId: dto.configId || undefined,
          configName: config?.name || undefined,
          shopId: dto.providerMetadata?.shopId,
          warehouseId: dto.providerMetadata?.warehouseId,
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
          length: item.length,
          width: item.width,
          height: item.height,
          sku: item.sku,
          productId: undefined,
          variantId: undefined,
        });
      });

      await shipmentItemRepo.save(shipmentItemsToCreate);

      if (isUpdate) {
        // Xác định các thay đổi để ghi log chi tiết với old và new values
        const changes = formatShipmentChanges(existingShipment!, dto);

        await historyRepo.save({
          shipmentId: shipment.id,
          action: ShipmentHistoryAction.UPDATED,
          oldStatus: existingShipment?.status,
          description: `Nhân viên ${userFullName} (${userName}) đã cập nhật vận đơn cho đơn hàng #${order.orderNumber}`,
          changes: changes,
          changedBy: userId,
          source: ShipmentHistorySource.INTERNAL,
        });
      } else {
        // Format changes cho create (old = undefined)
        const changes = formatShipmentChangesForCreate(dto);

        await historyRepo.save({
          shipmentId: shipment.id,
          action: ShipmentHistoryAction.CREATED,
          oldStatus: existingShipment?.status,
          description: `Nhân viên ${userFullName} (${userName}) đã tạo vận đơn cho đơn hàng #${order.orderNumber}`,
          changes: changes,
          changedBy: userId,
          source: ShipmentHistorySource.INTERNAL,
        });
      }

      // 9. Cập nhật lại vận đơn hiện tại cho đơn hàng
      await orderRepo.update(dto.orderId, {
        currentShipmentId: shipment.id,
      });

      // 10. Lấy ra vận đơn với các items
      const shipmentWithItems = await shipmentRepo.findOne({
        where: { id: shipment.id },
        relations: ["items"],
      });

      if (!shipmentWithItems) {
        throw new Error(
          `Shipment with id ${shipment.id} not found after creation`,
        );
      }

      const warehouseId = (shipmentWithItems.metadata as any)?.warehouseId;
      if (warehouseId && shipmentWithItems.status === ShipmentStatus.PENDING) {
        try {
          // Gọi sang Inventory để tạo phiếu xuất
          await this.createStockOutUseCase.execute({
            orderId: order.id,
            warehouseId: warehouseId,
            createdById: user.id,
            note: `Auto-export for Shipment #${shipmentWithItems.trackingNumber || shipmentWithItems.id}`
          });
          
          console.log(`✅ [AUTO-STOCK] Đã tạo phiếu xuất kho cho đơn hàng #${order.orderNumber}`);

        } catch (error) {
           console.error(`❌ [AUTO-STOCK] Lỗi trừ kho: ${error.message}`);
           // Ném lỗi để Frontend biết đường báo đỏ
           throw new Error(`Lỗi trừ tồn kho: ${error.message}. Vui lòng kiểm tra lại số lượng!`);
        }
      }

      return shipmentWithItems;
    });
  }
}
