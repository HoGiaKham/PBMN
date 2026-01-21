import { Inject, Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { ShippingProviderFactory } from "src/application/shipping/factories/shipping-provider.factory";
import { CreateShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";
import { IntegrationConfigEntity } from "src/domains/integration-config/domain/entities/integration-config.entity";
import { ShippingConfigData } from "src/domains/integration-config/domain/types/integration-config.types";
import { TelesalesTaskEntity } from "src/domains/telesales/domain/entities/telesales-task.entity";
import {
  OrderStatus,
  ShipmentHistorySource,
  ShipmentStatus,
  ShippingProvider,
} from "src/shared/enums/order.enums";
import { DataSource } from "typeorm";
import { OrderShipmentHistoryEntity } from "../../domain/entities/order-shipment-history.entity";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderEntity } from "../../domain/entities/order.entity";
import {
  ShipmentHistoryAction,
  ShipmentHistoryLogMessage,
  formatShipmentHistoryMessage,
} from "../utils/shipment-history-log-messages.utils";

/**
 * Use-case để gửi vận đơn sang provider
 * Chỉ cần orderId, tự truy vấn shipment từ DB
 */
@Injectable()
export class SendShipmentToProviderUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @Inject(ShippingProviderFactory)
    private readonly shippingFactory: ShippingProviderFactory,
  ) { }

  /**
   * Map shipment entity sang CreateShipmentPayload
   */
  private mapShipmentToPayload(
    shipment: OrderShipmentEntity,
    order: OrderEntity,
    integration: IntegrationConfigEntity,
  ): CreateShipmentPayload {
    const config = integration?.config as ShippingConfigData;

    return {
      orderId: order.id,
      orderNumber: String(order.orderNumber || order.id),
      items: (shipment.items || []).map((item) => ({
        title: item.title,
        sku: item.sku || "",
        quantity: item.quantity,
        price: item.price,
        total: item.price * item.quantity,
        weight: item.weight,
        length: item.length || 0,
        width: item.width || 0,
        height: item.height || 0,
      })),
      customer: {
        name: shipment.customer?.name || "",
        phone: shipment.customer?.phone || "",
        address: shipment.customer?.address || "",
        provinceId: shipment.customer?.provinceId || "",
        districtId: shipment.customer?.districtId || "",
        wardId: shipment.customer?.wardId || "",
        hamlet: shipment.customer?.hamlet,
        providerProvinceId: shipment.customer?.providerProvinceId,
        providerDistrictId: shipment.customer?.providerDistrictId,
        providerWardId: shipment.customer?.providerWardId,
      },
      pick: {
        name: shipment.pick?.name || "",
        phone: shipment.pick?.phone || "",
        address: shipment.pick?.address || "",
        provinceId: shipment.pick?.provinceId,
        districtId: shipment.pick?.districtId,
        wardId: shipment.pick?.wardId,
        providerProvinceId: shipment.pick?.providerProvinceId,
        providerDistrictId: shipment.pick?.providerDistrictId,
        providerWardId: shipment.pick?.providerWardId,
      },
      codAmount: shipment.codAmount ?? 0,
      codFailedAmount: (shipment.metadata as any)?.codFailedAmount || 50000,
      // isFreeShip: (!order.shippingFee || order.shippingFee === 0) ? true : false,
      // transport: (shipment.metadata as any)?.transport,
      // pickOption: (shipment.metadata as any)?.pickOption,
      // pickDate: (shipment.metadata as any)?.pickDate,
      note: shipment.notes || "",
      providerMetadata: {
        shopId: shipment.metadata?.shopId,
        token: config?.token,
      },
      configId: integration.id,
    };
  }

  async execute(orderId: string, userId: string): Promise<OrderShipmentEntity> {
    return this.dataSource.transaction(async (manager) => {
      const orderRepo = manager.getRepository(OrderEntity);
      const shipmentRepo = manager.getRepository(OrderShipmentEntity);
      const historyRepo = manager.getRepository(OrderShipmentHistoryEntity);
      const configRepo = manager.getRepository(IntegrationConfigEntity);

      // 1. Verify order exists
      const order = await orderRepo.findOne({ where: { id: orderId } });
      if (!order) {
        throw new Error(`Order with id ${orderId} not found`);
      }

      // 2. Get current shipment
      const shipment = await shipmentRepo.findOne({
        where: { id: order.currentShipmentId || "" },
        relations: ["items"],
      });

      if (!shipment) {
        throw new Error(`Shipment not found for order ${orderId}`);
      }

      // 3. Check shipment status
      if (shipment.status !== ShipmentStatus.DRAFT) {
        throw new Error(
          `Shipment with id ${shipment.id} is not in DRAFT status. Current status: ${shipment.status}`,
        );
      }

      // 4. Get integration config (không cần cho INTERNAL)
      let config: IntegrationConfigEntity | null = null;
      if (shipment.shippingProvider !== ShippingProvider.INTERNAL) {
        const configId = shipment.metadata?.configId;
        if (!configId) {
          throw new Error(
            `Config ID is required for provider ${shipment.shippingProvider}`,
          );
        }
        config = await configRepo.findOne({ where: { id: configId } });
      }

      if (!config) {
        throw new Error(`Integration config with id ${shipment.metadata?.configId} not found`);
      }

      // 5. Send to provider (skip cho INTERNAL)
      let shipmentResult: { trackingCode: string; fee?: number } | null = null;
      let finalStatus = ShipmentStatus.PENDING;

      if (shipment.shippingProvider !== ShippingProvider.INTERNAL) {
        const shippingProvider = this.shippingFactory.getProviderByEnum(
          shipment.shippingProvider!,
        );
        if (!shippingProvider) {
          throw new Error(
            `Shipping provider ${shipment.shippingProvider} is not available`,
          );
        }
        const payload = this.mapShipmentToPayload(shipment, order, config);
        shipmentResult = await shippingProvider.createShipment(payload);
        finalStatus = ShipmentStatus.PENDING;
      }

      // 6. Update shipment entity
      await shipmentRepo.update(shipment.id, {
        trackingNumber: shipmentResult?.trackingCode || shipment.trackingNumber,
        status: finalStatus,
      });

      const updatedShipment = await shipmentRepo.findOne({
        where: { id: shipment.id },
        relations: ["items"],
      });

      if (!updatedShipment) {
        throw new Error(
          `Shipment with id ${shipment.id} not found after update`,
        );
      }

      // 7. Create history entry
      const historyEntry = historyRepo.create({
        shipmentId: updatedShipment.id,
        action: ShipmentHistoryAction.STATUS_CHANGED,
        oldStatus: ShipmentStatus.DRAFT,
        newStatus: finalStatus,
        description: shipmentResult?.trackingCode
          ? formatShipmentHistoryMessage(
            ShipmentHistoryLogMessage.SHIPMENT_CREATED_AND_SENT,
            {
              trackingCode: shipmentResult.trackingCode,
            },
          )
          : ShipmentHistoryLogMessage.SHIPMENT_CREATED_DRAFT,
        changes: {
          trackingNumber: shipmentResult?.trackingCode,
          provider: shipment.shippingProvider,
          configId: shipment.metadata?.configId,
          shopId: shipment.metadata?.shopId,
          fee: shipmentResult?.fee,
          sentBy: userId,
        },
        source: ShipmentHistorySource.INTERNAL,
        changedBy: userId,
      });

      await historyRepo.save(historyEntry);

      // 8. Update telesales tasks: set isEditable = false cho tất cả tasks liên quan đến order này
      const taskRepo = manager.getRepository(TelesalesTaskEntity);
      await taskRepo.update({ orderId: order.id }, { isEditable: false });

      // 9. Update order status
      const orderUpdates: any = {
        orderStatus: OrderStatus.PENDING_SHIPMENT,
      };

      if (
        order.orderStatus === OrderStatus.CONFIRMED ||
        order.orderStatus === OrderStatus.CANCELLED
      ) {
        await orderRepo.update(orderId, orderUpdates);
      }

      return updatedShipment;
    });
  }
}
