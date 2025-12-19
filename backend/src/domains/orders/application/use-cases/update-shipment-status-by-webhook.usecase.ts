import { Injectable, Inject } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource, EntityManager } from "typeorm";
import { OrderShipmentRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderShipmentRepository } from "../../domain/repositories/order-shipment.repository.interface";
import { mapShipmentStatusToOrderStatus } from "../utils/shipment-to-order-status-mapper.utils";
import { CreateOrderHistoryUseCase } from "./create-order-history.usecase";
import { OrderEntity } from "../../domain/entities/order.entity";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import {
  UpdateShipmentStatusByWebhookDto,
  UpdateShipmentStatusByWebhookResult,
} from "../dto/update-shipment-status-by-webhook.dto";

@Injectable()
export class UpdateShipmentStatusByWebhookUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @Inject(OrderShipmentRepositoryToken)
    private readonly shipmentRepo: IOrderShipmentRepository,
    private readonly createOrderHistory: CreateOrderHistoryUseCase,
  ) {}

  async execute(
    dto: UpdateShipmentStatusByWebhookDto,
  ): Promise<UpdateShipmentStatusByWebhookResult> {
    const {
      trackingNumber,
      providerName,
      providerStatus,
      providerStatusLabel,
      mappedStatus,
      webhookTime,
      webhookLogId,
      webhookMetadata = {},
      reasonDeliveryFailed = null,
    } = dto;

    const normalizedProviderStatus = providerStatus ?? null;
    const normalizedProviderStatusLabel = providerStatusLabel ?? null;

    const shipment =
      await this.shipmentRepo.findByTrackingNumber(trackingNumber);
    if (!shipment) {
      return {
        ok: false,
        success: false,
        error: `Shipment not found for tracking number: ${trackingNumber}`,
      };
    }

    if (!shipment.orderId) {
      return {
        ok: true,
        success: true,
        skippedReason: "Shipment has no orderId (mismatch)",
      };
    }

    const effectiveWebhookTime = webhookTime || new Date();

    if (
      shipment.statusChangedAt &&
      effectiveWebhookTime < shipment.statusChangedAt
    ) {
      await this.createOrderHistory.execute({
        shipment,
        trackingNumber,
        providerName,
        providerStatus: normalizedProviderStatus,
        providerStatusLabel: normalizedProviderStatusLabel,
        oldStatus: shipment.status,
        newStatus: null,
        webhookMetadata,
        webhookLogId,
      });

      return {
        ok: true,
        success: true,
        skippedReason: "Webhook time older than current statusChangedAt",
      };
    }

    if (!mappedStatus) {
      await this.createOrderHistory.execute({
        shipment,
        trackingNumber,
        providerName,
        providerStatus: normalizedProviderStatus,
        providerStatusLabel: normalizedProviderStatusLabel,
        oldStatus: shipment.status,
        newStatus: null,
        webhookMetadata,
        webhookLogId,
      });

      return {
        ok: true,
        success: true,
        skippedReason: "Status has no mapping",
      };
    }

    if (shipment.status === mappedStatus) {
      await this.createOrderHistory.execute({
        shipment,
        trackingNumber,
        providerName,
        providerStatus: normalizedProviderStatus,
        providerStatusLabel: normalizedProviderStatusLabel,
        oldStatus: shipment.status,
        newStatus: mappedStatus,
        webhookMetadata,
        webhookLogId,
      });

      return {
        ok: true,
        success: true,
        statusUpdated: false,
        orderStatusUpdated: false,
        message: "Status unchanged, history logged",
        shipmentId: shipment.id,
        orderId: shipment.orderId || undefined,
      };
    }

    const orderRepo = this.dataSource.getRepository(OrderEntity);
    const order = shipment.orderId
      ? await orderRepo.findOne({
          where: { id: shipment.orderId },
          relations: ["currentShipment"],
        })
      : null;

    const shouldUpdateOrder =
      order && order.currentShipmentId === shipment.id && mappedStatus !== null;

    const mappedOrderStatus = shouldUpdateOrder
      ? mapShipmentStatusToOrderStatus(mappedStatus)
      : null;

    const shouldUpdateOrderStatus =
      shouldUpdateOrder &&
      mappedOrderStatus !== null &&
      (!order?.statusChangedAt ||
        effectiveWebhookTime >= order.statusChangedAt);

    await this.dataSource.transaction(async (manager: EntityManager) => {
      const oldStatus = shipment.status;
      const oldOrderStatus = order?.orderStatus;

      await manager.update(OrderShipmentEntity, shipment.id, {
        status: mappedStatus,
        statusChangedAt: effectiveWebhookTime,
        providerShippingStatus: normalizedProviderStatus,
        reasonDeliveryFailed: reasonDeliveryFailed,
      });

      if (shouldUpdateOrderStatus && order) {
        await manager.update(OrderEntity, order.id, {
          orderStatus: mappedOrderStatus,
          statusChangedAt: effectiveWebhookTime,
        });
      }

      await this.createOrderHistory.executeInTransaction(manager, {
        shipment,
        trackingNumber,
        providerName,
        providerStatus: normalizedProviderStatus,
        providerStatusLabel: normalizedProviderStatusLabel,
        oldStatus,
        newStatus: mappedStatus,
        oldOrderStatus,
        newOrderStatus: shouldUpdateOrderStatus ? mappedOrderStatus : null,
        webhookMetadata,
        webhookLogId,
      });
    });

    return {
      ok: true,
      success: true,
      statusUpdated: true,
      orderStatusUpdated: shouldUpdateOrderStatus || undefined,
      mappedOrderStatus,
      shipmentId: shipment.id,
      orderId: shipment.orderId || undefined,
    };
  }
}
