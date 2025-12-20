import { Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { ShipmentHistorySource } from "src/shared/enums/order.enums";
import { DataSource, EntityManager } from "typeorm";
import { OrderHistoryEntity } from "../../domain/entities/order-history.entity";
import { OrderShipmentHistoryEntity } from "../../domain/entities/order-shipment-history.entity";
import { CreateWebhookHistoryDto } from "../dto/create-webhook-history.dto";
import { CreateShipmentHistoryDto } from "../dto/create-shipment-history.dto";
import {
  OrderHistoryAction,
  OrderHistoryLogMessage,
  WebhookHistoryLogMessage,
  formatHistoryMessage,
} from "../utils/order-history-log-messages.utils";
import {
  ShipmentHistoryAction,
  ShipmentHistoryLogMessage,
  formatShipmentHistoryMessage,
} from "../utils/shipment-history-log-messages.utils";
import {
  getOrderStatusLabel,
  getShipmentStatusLabel,
} from "../utils/status-mapping.utils";

/**
 * Use case để tạo history logs cho cả webhook và internal updates
 * Hỗ trợ cả việc tạo trong transaction riêng hoặc trong transaction có sẵn
 */
@Injectable()
export class CreateOrderHistoryUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Tạo history logs trong transaction riêng (cho webhook - backward compatibility)
   */
  async execute(dto: CreateWebhookHistoryDto): Promise<void> {
    await this.dataSource.transaction(async (manager: EntityManager) => {
      await this.executeInTransaction(manager, this.convertWebhookDtoToShipmentDto(dto));
    });
  }

  /**
   * Tạo history logs trong transaction có sẵn (cho webhook - backward compatibility)
   */
  async executeInTransaction(
    manager: EntityManager,
    dto: CreateWebhookHistoryDto | CreateShipmentHistoryDto,
  ): Promise<void> {
    // Convert webhook DTO nếu cần
    const shipmentDto: CreateShipmentHistoryDto =
      "providerName" in dto && dto.providerName
        ? this.convertWebhookDtoToShipmentDto(dto as CreateWebhookHistoryDto)
        : (dto as CreateShipmentHistoryDto);

    await this.executeShipmentHistoryInTransaction(manager, shipmentDto);
  }

  /**
   * Tạo history logs cho shipment (internal method)
   */
  private async executeShipmentHistoryInTransaction(
    manager: EntityManager,
    dto: CreateShipmentHistoryDto,
  ): Promise<void> {
    const {
      shipment,
      oldStatus,
      newStatus,
      oldOrderStatus,
      newOrderStatus,
      source,
      userId,
      trackingNumber,
      providerName,
      providerStatus,
      providerStatusLabel,
      webhookMetadata = {},
      webhookLogId,
    } = dto;

    const shipmentHistoryRepo = manager.getRepository(
      OrderShipmentHistoryEntity,
    );
    const orderHistoryRepo = manager.getRepository(OrderHistoryEntity);

    // 1. Ghi shipment history
    let shipmentHistoryDescription: string;
    let shipmentChanges: Record<string, any> = {
      previousStatus: oldStatus,
      newStatus: newStatus,
      trackingNumber: shipment.trackingNumber || trackingNumber,
    };

    if (source === ShipmentHistorySource.WEBHOOK) {
      // Logic cho webhook
      const mappedStatusLabel = newStatus
        ? getShipmentStatusLabel(newStatus)
        : null;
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
          { providerName: providerName || "Unknown" },
        );
      }

      shipmentChanges = {
        ...shipmentChanges,
        ...webhookMetadata,
        provider: providerName,
        providerStatus: providerStatus,
        providerStatusLabel: providerStatusLabel,
        webhookLogId: webhookLogId,
      };
    } else {
      // Logic cho internal
      shipmentHistoryDescription = formatShipmentHistoryMessage(
        ShipmentHistoryLogMessage.STATUS_CHANGED,
        {
          oldStatus: oldStatus,
          newStatus: newStatus || oldStatus,
        },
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
        changes: shipmentChanges,
        changedBy: userId,
        source: source,
      }),
    );

    // 2. Ghi order history (nếu có order)
    if (shipment.orderId) {
      // Với internal, chỉ ghi order history nếu có order status change
      if (source === ShipmentHistorySource.INTERNAL && !newOrderStatus) {
        return;
      }

      const orderAction = newOrderStatus
        ? OrderHistoryAction.STATUS_CHANGED
        : newStatus
          ? OrderHistoryAction.UPDATED
          : OrderHistoryAction.UPDATED;

      let orderDescription: string;
      let orderChanges: Record<string, any> = {
        shipmentId: shipment.id,
        trackingNumber: shipment.trackingNumber || trackingNumber,
        previousStatus: oldOrderStatus,
        newStatus: newOrderStatus,
      };

      if (source === ShipmentHistorySource.WEBHOOK) {
        // Logic cho webhook
        const newOrderStatusLabel = newOrderStatus
          ? getOrderStatusLabel(newOrderStatus)
          : null;
        orderDescription = newOrderStatus
          ? formatHistoryMessage(
              WebhookHistoryLogMessage.ORDER_STATUS_UPDATED_FROM_SHIPMENT,
              {
                providerName: providerName || "Unknown",
                newOrderStatus: newOrderStatusLabel || newOrderStatus || "N/A",
              },
            )
          : formatHistoryMessage(
              WebhookHistoryLogMessage.ORDER_UPDATED_FROM_SHIPMENT,
              {
                providerName: providerName || "Unknown",
                shipmentDescription: shipmentHistoryDescription,
              },
            );

        orderChanges = {
          ...orderChanges,
          provider: providerName,
          providerStatus: providerStatus,
          providerStatusLabel: providerStatusLabel,
          shipmentOldStatus: newStatus ? oldStatus : undefined,
          shipmentNewStatus: newStatus || undefined,
          ...webhookMetadata,
          webhookLogId: webhookLogId,
        };
      } else {
        // Logic cho internal (đã kiểm tra newOrderStatus ở trên)
        orderDescription = formatHistoryMessage(
          OrderHistoryLogMessage.STATUS_CHANGED,
          {
            oldStatus: oldOrderStatus || "N/A",
            newStatus: newOrderStatus!,
          },
        );
      }

      await orderHistoryRepo.save(
        orderHistoryRepo.create({
          orderId: shipment.orderId,
          action: orderAction,
          oldStatus: newOrderStatus ? oldOrderStatus : undefined,
          newStatus: newOrderStatus || undefined,
          description: orderDescription,
          changes: orderChanges,
          changedBy: userId,
          source: source,
        }),
      );
    }
  }

  /**
   * Convert webhook DTO sang shipment DTO (backward compatibility)
   */
  private convertWebhookDtoToShipmentDto(
    dto: CreateWebhookHistoryDto,
  ): CreateShipmentHistoryDto {
    return {
      shipment: dto.shipment,
      oldStatus: dto.oldStatus,
      newStatus: dto.newStatus,
      oldOrderStatus: dto.oldOrderStatus,
      newOrderStatus: dto.newOrderStatus,
      source: ShipmentHistorySource.WEBHOOK,
      trackingNumber: dto.trackingNumber,
      providerName: dto.providerName,
      providerStatus: dto.providerStatus,
      providerStatusLabel: dto.providerStatusLabel,
      webhookMetadata: dto.webhookMetadata,
      webhookLogId: dto.webhookLogId,
    };
  }
}
