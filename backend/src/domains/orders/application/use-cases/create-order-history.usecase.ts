import { Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { ShipmentHistorySource } from "src/shared/enums/order.enums";
import { DataSource, EntityManager } from "typeorm";
import { OrderHistoryEntity } from "../../domain/entities/order-history.entity";
import { OrderShipmentHistoryEntity } from "../../domain/entities/order-shipment-history.entity";
import { CreateWebhookHistoryDto } from "../dto/create-webhook-history.dto";
import {
  OrderHistoryAction,
  WebhookHistoryLogMessage,
  formatHistoryMessage,
} from "../utils/order-history-log-messages.utils";
import { ShipmentHistoryAction } from "../utils/shipment-history-log-messages.utils";
import {
  getOrderStatusLabel,
  getShipmentStatusLabel,
} from "../utils/status-mapping.utils";

/**
 * Use case để tạo history logs từ webhook (generic cho tất cả providers)
 * Hỗ trợ cả việc tạo trong transaction riêng hoặc trong transaction có sẵn
 */
@Injectable()
export class CreateOrderHistoryUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Tạo history logs trong transaction riêng
   */
  async execute(dto: CreateWebhookHistoryDto): Promise<void> {
    await this.dataSource.transaction(async (manager: EntityManager) => {
      await this.executeInTransaction(manager, dto);
    });
  }

  /**
   * Tạo history logs trong transaction có sẵn
   */
  async executeInTransaction(
    manager: EntityManager,
    dto: CreateWebhookHistoryDto,
  ): Promise<void> {
    const {
      shipment,
      trackingNumber,
      providerName,
      providerStatus,
      providerStatusLabel,
      oldStatus,
      newStatus,
      oldOrderStatus,
      newOrderStatus,
      webhookMetadata = {},
      webhookLogId,
    } = dto;

    const shipmentHistoryRepo = manager.getRepository(
      OrderShipmentHistoryEntity,
    );
    const orderHistoryRepo = manager.getRepository(OrderHistoryEntity);

    // 1. Ghi shipment history
    const mappedStatusLabel = newStatus
      ? getShipmentStatusLabel(newStatus)
      : null;
    let shipmentHistoryDescription: string;
    if (newStatus && mappedStatusLabel) {
      shipmentHistoryDescription = formatHistoryMessage(
        WebhookHistoryLogMessage.SHIPMENT_STATUS_UPDATED,
        { statusLabel: mappedStatusLabel },
      );
    } else if (providerStatusLabel) {
      shipmentHistoryDescription = formatHistoryMessage(
        WebhookHistoryLogMessage.SHIPMENT_UPDATED_WITH_PROVIDER_LABEL,
        { providerStatusLabel },
      );
    } else if (providerStatus) {
      shipmentHistoryDescription = formatHistoryMessage(
        WebhookHistoryLogMessage.SHIPMENT_UPDATED_WITH_PROVIDER_STATUS,
        { providerStatus },
      );
    } else {
      shipmentHistoryDescription = formatHistoryMessage(
        WebhookHistoryLogMessage.SHIPMENT_UPDATED_FROM_PROVIDER,
        { providerName },
      );
    }

    await shipmentHistoryRepo.save(
      shipmentHistoryRepo.create({
        shipmentId: shipment.id,
        action: newStatus
          ? ShipmentHistoryAction.STATUS_CHANGED
          : ShipmentHistoryAction.UPDATED,
        oldStatus: newStatus ? oldStatus : undefined,
        newStatus: newStatus || undefined,
        description: shipmentHistoryDescription,
        changes: {
          ...webhookMetadata,
          provider: providerName,
          providerStatus: providerStatus,
          providerStatusLabel: providerStatusLabel,
          trackingNumber: trackingNumber,
          webhookLogId: webhookLogId,
        },
        source: ShipmentHistorySource.WEBHOOK,
      }),
    );

    // 2. Ghi order history (nếu có order)
    if (shipment.orderId) {
      const orderAction = newOrderStatus
        ? OrderHistoryAction.STATUS_CHANGED
        : newStatus
          ? OrderHistoryAction.UPDATED
          : OrderHistoryAction.UPDATED;

      const newOrderStatusLabel = newOrderStatus
        ? getOrderStatusLabel(newOrderStatus)
        : null;
      const orderDescription = newOrderStatus
        ? formatHistoryMessage(
            WebhookHistoryLogMessage.ORDER_STATUS_UPDATED_FROM_SHIPMENT,
            {
              providerName,
              newOrderStatus: newOrderStatusLabel || newOrderStatus || "N/A",
            },
          )
        : formatHistoryMessage(
            WebhookHistoryLogMessage.ORDER_UPDATED_FROM_SHIPMENT,
            {
              providerName,
              shipmentDescription: shipmentHistoryDescription,
            },
          );

      await orderHistoryRepo.save(
        orderHistoryRepo.create({
          orderId: shipment.orderId,
          action: orderAction,
          oldStatus: newOrderStatus ? oldOrderStatus : undefined,
          newStatus: newOrderStatus || undefined,
          description: orderDescription,
          changes: {
            shipmentId: shipment.id,
            trackingNumber: trackingNumber,
            provider: providerName,
            providerStatus: providerStatus,
            providerStatusLabel: providerStatusLabel,
            shipmentOldStatus: newStatus ? oldStatus : undefined,
            shipmentNewStatus: newStatus || undefined,
            ...webhookMetadata,
            webhookLogId: webhookLogId,
          },
          source: ShipmentHistorySource.WEBHOOK,
        }),
      );
    }
  }
}
