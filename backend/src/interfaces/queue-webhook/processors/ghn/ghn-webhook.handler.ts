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
  OrderStatus,
} from "src/shared/enums/order.enums";
import { OrderShipmentEntity } from "src/domains/orders/domain/entities/order-shipment.entity";
import { OrderShipmentHistoryEntity } from "src/domains/orders/domain/entities/order-shipment-history.entity";
import { OrderHistoryEntity } from "src/domains/orders/domain/entities/order-history.entity";
import { OrderShipmentRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderShipmentRepository } from "src/domains/orders/domain/repositories/order-shipment.repository.interface";
import { ShipmentHistoryAction } from "src/domains/orders/application/utils/shipment-history-log-messages.utils";
import { OrderHistoryAction } from "src/domains/orders/application/utils/order-history-log-messages.utils";
import { mapGHNStatusToShipmentStatus } from "src/domains/orders/application/utils/shipping-provider-status-mapper.utils";
import { mapShipmentStatusToOrderStatus } from "src/domains/orders/application/utils/shipment-to-order-status-mapper.utils";
import { OrderEntity } from "src/domains/orders/domain/entities/order.entity";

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

      // Parse time từ webhook
      const webhookTime = payload.Time ? new Date(payload.Time) : new Date();

      // Kiểm tra nếu webhook time cũ hơn statusChangedAt hiện tại thì không update, chỉ ghi log
      if (shipment.statusChangedAt && webhookTime < shipment.statusChangedAt) {
        this.logger.warn(
          `Webhook time (${webhookTime.toISOString()}) is older than shipment statusChangedAt (${shipment.statusChangedAt.toISOString()}). Skipping status update, only logging.`,
        );
        await this.createHistoryLogs(shipment, payload, null, webhookLogId);
        return {
          ok: true,
          success: true,
          provider: "ghn",
          orderCode: payload.OrderCode,
          status: payload.Status,
          message: "Webhook time is older than current statusChangedAt, status not updated",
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

      // Load order với currentShipment để kiểm tra
      const orderRepo = this.dataSource.getRepository(OrderEntity);
      const order = shipment.orderId
        ? await orderRepo.findOne({
            where: { id: shipment.orderId },
            relations: ["currentShipment"],
          })
        : null;

      // Kiểm tra nếu order có currentShipment là shipment này
      const shouldUpdateOrder =
        order &&
        order.currentShipmentId === shipment.id &&
        mappedStatus !== null;

      // Map shipment status sang order status nếu cần
      const mappedOrderStatus = shouldUpdateOrder
        ? mapShipmentStatusToOrderStatus(mappedStatus)
        : null;

      // Kiểm tra nếu order status cần update và webhook time hợp lệ
      const shouldUpdateOrderStatus =
        shouldUpdateOrder &&
        mappedOrderStatus !== null &&
        (!order.statusChangedAt || webhookTime >= order.statusChangedAt);

      // Update shipment status và ghi log trong transaction
      return await this.dataSource.transaction(
        async (manager: EntityManager) => {
          const oldStatus = shipment.status;
          const oldOrderStatus = order?.orderStatus;

          // Update shipment status và statusChangedAt
          await manager.update(OrderShipmentEntity, shipment.id, {
            status: mappedStatus,
            statusChangedAt: webhookTime,
          });

          // Update order status nếu cần
          if (shouldUpdateOrderStatus && order) {
            await manager.update(OrderEntity, order.id, {
              orderStatus: mappedOrderStatus,
              statusChangedAt: webhookTime,
            });
            this.logger.log(
              `Updated order ${order.id} status from ${oldOrderStatus} to ${mappedOrderStatus} based on shipment status ${mappedStatus}`,
            );
          }

          // Ghi log
          await this.createHistoryLogsInTransaction(
            manager,
            shipment,
            payload,
            oldStatus,
            mappedStatus,
            webhookLogId,
            oldOrderStatus,
            shouldUpdateOrderStatus ? mappedOrderStatus : null,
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
            orderStatusUpdated: shouldUpdateOrderStatus,
            mappedOrderStatus: mappedOrderStatus || undefined,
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
        undefined,
        undefined,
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
    oldOrderStatus?: OrderStatus,
    newOrderStatus?: OrderStatus | null,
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
      const orderAction = newOrderStatus
        ? OrderHistoryAction.STATUS_CHANGED
        : newStatus
          ? OrderHistoryAction.UPDATED
          : OrderHistoryAction.UPDATED;

      const orderDescription = newOrderStatus
        ? `Nhận thông báo từ đơn vị vận chuyển GHN cho vận đơn ${payload.OrderCode}: Trạng thái vận đơn ${payload.Status} (${newStatus}) -> Trạng thái đơn hàng ${oldOrderStatus} -> ${newOrderStatus}`
        : `Nhận thông báo từ đơn vị vận chuyển GHN cho vận đơn ${payload.OrderCode}: ${shipmentHistoryDescription}`;

      await orderHistoryRepo.save(
        orderHistoryRepo.create({
          orderId: shipment.orderId,
          action: orderAction,
          oldStatus: newOrderStatus ? oldOrderStatus : undefined,
          newStatus: newOrderStatus || undefined,
          description: orderDescription,
          changes: {
            shipmentId: shipment.id,
            trackingNumber: payload.OrderCode,
            ghnStatus: payload.Status,
            ghnDescription: payload.Description,
            ghnTime: payload.Time,
            shipmentOldStatus: newStatus ? oldStatus : undefined,
            shipmentNewStatus: newStatus || undefined,
            webhookLogId: webhookLogId,
          },
          source: ShipmentHistorySource.WEBHOOK,
        }),
      );
    }
  }
}
