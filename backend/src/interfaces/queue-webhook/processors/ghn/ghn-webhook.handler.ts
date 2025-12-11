import { Injectable, Logger, Inject } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { Job } from "bullmq";
import { DataSource, EntityManager } from "typeorm";
import { GHNWebhookJob } from "src/interfaces/queue-webhook/interfaces/shipping-webhook";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";
import {
  ShipmentStatus,
  ShipmentHistorySource,
} from "src/shared/enums/order.enums";
import { OrderShipmentEntity } from "src/domains/orders/domain/entities/order-shipment.entity";
import { OrderShipmentHistoryEntity } from "src/domains/orders/domain/entities/order-shipment-history.entity";
import { OrderHistoryEntity } from "src/domains/orders/domain/entities/order-history.entity";
import { OrderShipmentRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderShipmentRepository } from "src/domains/orders/domain/repositories/order-shipment.repository.interface";
import { ShipmentHistoryAction } from "src/domains/orders/application/utils/shipment-history-log-messages.utils";
import { OrderHistoryAction } from "src/domains/orders/application/utils/order-history-log-messages.utils";

/**
 * Mapping từ GHN status sang ShipmentStatus nội bộ
 * Nếu status không có trong mapping, trả về null (không update)
 */
function mapGHNStatusToShipmentStatus(
  ghnStatus: string,
): ShipmentStatus | null {
  const statusMap: Record<string, ShipmentStatus> = {
    // GHN status -> Internal status
    ready_to_pick: ShipmentStatus.PENDING,
    picking: ShipmentStatus.PICKING,
    picked: ShipmentStatus.PICKED,
    delivering: ShipmentStatus.OUT_FOR_DELIVERY,
    delivered: ShipmentStatus.DELIVERED,
    delivery_fail: ShipmentStatus.FAILED_DELIVERY,
    return: ShipmentStatus.RETURNING,
    returned: ShipmentStatus.RETURNED,
    cancel: ShipmentStatus.CANCELLED,
    cancelled: ShipmentStatus.CANCELLED,
  };

  // Normalize status (lowercase, trim)
  const normalizedStatus = ghnStatus?.toLowerCase().trim();
  return statusMap[normalizedStatus] || null;
}

@Injectable()
export class GHNWebhookHandler implements IJobHandler<GHNWebhookJob> {
  private readonly logger = new Logger(GHNWebhookHandler.name);

  readonly key = JOBS.SHIPPING_WEBHOOK_GHN;

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @Inject(OrderShipmentRepositoryToken)
    private readonly shipmentRepository: IOrderShipmentRepository,
  ) {}

  /**
   * Job handler - Xử lý webhook từ GHN
   * - Tìm shipment theo OrderCode (tracking number)
   * - Map GHN status sang internal status
   * - Update shipment status nếu có mapping
   * - Ghi log vào shipment history và order history
   */
  async handle(job: Job<GHNWebhookJob>) {
    try {
      const { payload, webhookLogId } = job.data;

      this.logger.log(
        `Processing GHN webhook - OrderCode: ${payload.OrderCode}, Status: ${payload.Status}`,
      );

      if (webhookLogId) {
        this.logger.log(`Webhook Log ID: ${webhookLogId}`);
      }

      // Tìm shipment theo tracking number (OrderCode)
      const shipment = await this.shipmentRepository.findByTrackingNumber(
        payload.OrderCode,
      );

      if (!shipment) {
        this.logger.warn(
          `Shipment not found for tracking number: ${payload.OrderCode}`,
        );
        return {
          ok: false,
          error: `Shipment not found for tracking number: ${payload.OrderCode}`,
          provider: "ghn",
          orderCode: payload.OrderCode,
          status: payload.Status,
        };
      }

      // Map GHN status sang internal status
      const mappedStatus = mapGHNStatusToShipmentStatus(payload.Status);

      if (!mappedStatus) {
        this.logger.warn(
          `No mapping found for GHN status: ${payload.Status}. Shipment status will not be updated.`,
        );
        // Vẫn ghi log nhưng không update status
        await this.createHistoryLogs(shipment, payload, null, webhookLogId);
        return {
          ok: true,
          success: true,
          provider: "ghn",
          orderCode: payload.OrderCode,
          status: payload.Status,
          message: `Status ${payload.Status} has no mapping, shipment status not updated`,
        };
      }

      // Kiểm tra nếu status không thay đổi
      if (shipment.status === mappedStatus) {
        this.logger.log(
          `Shipment status is already ${mappedStatus}, skipping update`,
        );
        // Vẫn ghi log để track webhook
        await this.createHistoryLogs(
          shipment,
          payload,
          mappedStatus,
          webhookLogId,
        );
        return {
          ok: true,
          success: true,
          provider: "ghn",
          orderCode: payload.OrderCode,
          status: payload.Status,
          mappedStatus: mappedStatus,
          message: "Status unchanged, history logged",
        };
      }

      // Update shipment status và ghi log trong transaction
      return await this.dataSource.transaction(
        async (manager: EntityManager) => {
          const oldStatus = shipment.status;

          // Update shipment status
          await manager.update(OrderShipmentEntity, shipment.id, {
            status: mappedStatus,
          });

          // Ghi log
          await this.createHistoryLogsInTransaction(
            manager,
            shipment,
            payload,
            oldStatus,
            mappedStatus,
            webhookLogId,
          );

          this.logger.log(
            `Successfully updated shipment ${shipment.id} status from ${oldStatus} to ${mappedStatus}`,
          );

          return {
            ok: true,
            success: true,
            provider: "ghn",
            orderCode: payload.OrderCode,
            status: payload.Status,
            mappedStatus: mappedStatus,
            shipmentId: shipment.id,
          };
        },
      );
    } catch (error) {
      this.logger.error(
        `Failed to process GHN webhook: ${error.message}`,
        error.stack,
      );
      return { ok: false, error: error.message };
    }
  }

  /**
   * Tạo history logs (shipment và order) khi không có transaction
   */
  private async createHistoryLogs(
    shipment: OrderShipmentEntity,
    payload: GHNWebhookJob["payload"],
    newStatus: ShipmentStatus | null,
    webhookLogId?: string,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager: EntityManager) => {
      await this.createHistoryLogsInTransaction(
        manager,
        shipment,
        payload,
        shipment.status,
        newStatus,
        webhookLogId,
      );
    });
  }

  /**
   * Tạo history logs trong transaction
   */
  private async createHistoryLogsInTransaction(
    manager: EntityManager,
    shipment: OrderShipmentEntity,
    payload: GHNWebhookJob["payload"],
    oldStatus: ShipmentStatus,
    newStatus: ShipmentStatus | null,
    webhookLogId?: string,
  ): Promise<void> {
    const shipmentHistoryRepo = manager.getRepository(
      OrderShipmentHistoryEntity,
    );
    const orderHistoryRepo = manager.getRepository(OrderHistoryEntity);

    // 1. Ghi shipment history
    const shipmentHistoryDescription = newStatus
      ? `Nhận thông báo từ đơn vị vận chuyển: Trạng thái ${payload.Status} (${newStatus})`
      : `Nhận thông báo từ đơn vị vận chuyển: ${payload.Status}`;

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
          ghnStatus: payload.Status,
          ghnOrderCode: payload.OrderCode,
          ghnDescription: payload.Description,
          ghnTime: payload.Time,
          ghnType: payload.Type,
          ghnWarehouse: payload.Warehouse,
          ghnShipperName: payload.ShipperName,
          ghnShipperPhone: payload.ShipperPhone,
          ghnReason: payload.Reason,
          ghnReasonCode: payload.ReasonCode,
          ghnTotalFee: payload.TotalFee,
          ghnCODAmount: payload.CODAmount,
          webhookLogId: webhookLogId,
        },
        source: ShipmentHistorySource.WEBHOOK,
      }),
    );

    // 2. Ghi order history (nếu có order)
    if (shipment.orderId) {
      await orderHistoryRepo.save(
        orderHistoryRepo.create({
          orderId: shipment.orderId,
          action: newStatus
            ? OrderHistoryAction.STATUS_CHANGED
            : OrderHistoryAction.UPDATED,
          oldStatus: newStatus ? oldStatus : undefined,
          newStatus: newStatus || undefined,
          description: `Nhận thông báo từ đơn vị vận chuyển GHN cho vận đơn ${payload.OrderCode}: ${shipmentHistoryDescription}`,
          changes: {
            shipmentId: shipment.id,
            trackingNumber: payload.OrderCode,
            ghnStatus: payload.Status,
            ghnDescription: payload.Description,
            ghnTime: payload.Time,
            webhookLogId: webhookLogId,
          },
          source: ShipmentHistorySource.WEBHOOK,
        }),
      );
    }
  }
}
