import { Injectable, Logger, Inject } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { Job } from "bullmq";
import { DataSource, EntityManager } from "typeorm";
import { ViettelPostWebhookJob } from "src/interfaces/queue-webhook/interfaces/shipping-webhook";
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

// Mapping Viettel Post ORDER_STATUS -> ShipmentStatus
function mapViettelPostStatusToShipmentStatus(
  status: number,
): ShipmentStatus | null {
  const statusMap: Record<number, ShipmentStatus> = {
    101: ShipmentStatus.CANCELLED, // ViettelPost hủy đơn hàng
    107: ShipmentStatus.CANCELLED, // Đối tác yêu cầu hủy
    201: ShipmentStatus.CANCELLED, // Hủy nhập phiếu gửi
    501: ShipmentStatus.DELIVERED, // Phát thành công
    503: ShipmentStatus.CANCELLED, // Hủy/Hoàn theo yêu cầu KH
    504: ShipmentStatus.RETURNED, // Chuyển trả người gửi
  };

  return statusMap[status] || null;
}

@Injectable()
export class ViettelPostWebhookHandler
  implements IJobHandler<ViettelPostWebhookJob>
{
  private readonly logger = new Logger(ViettelPostWebhookHandler.name);

  readonly key = JOBS.SHIPPING_WEBHOOK_VIETTEL_POST;

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @Inject(OrderShipmentRepositoryToken)
    private readonly shipmentRepository: IOrderShipmentRepository,
  ) {}

  /**
   * Job handler - Xử lý webhook từ Viettel Post
   * - Tìm shipment theo ORDER_NUMBER (tracking number)
   * - Map status sang internal ShipmentStatus
   * - Update nếu có mapping
   * - Ghi shipment history & order history với source WEBHOOK
   */
  async handle(job: Job<ViettelPostWebhookJob>) {
    try {
      const { payload, webhookLogId } = job.data;
      const data = payload.DATA;

      this.logger.log(
        `Processing Viettel Post webhook - OrderNumber: ${data.ORDER_NUMBER}, Status: ${data.ORDER_STATUS}`,
      );

      // Tìm shipment theo ORDER_NUMBER (tracking number)
      const shipment = await this.shipmentRepository.findByTrackingNumber(
        data.ORDER_NUMBER,
      );

      if (!shipment) {
        this.logger.warn(
          `Shipment not found for tracking number: ${data.ORDER_NUMBER}`,
        );
        return {
          ok: false,
          error: `Shipment not found for tracking number: ${data.ORDER_NUMBER}`,
          provider: "viettel_post",
          orderNumber: data.ORDER_NUMBER,
          status: data.ORDER_STATUS,
        };
      }

      const mappedStatus = mapViettelPostStatusToShipmentStatus(
        data.ORDER_STATUS,
      );

      if (!mappedStatus) {
        this.logger.warn(
          `No mapping found for Viettel Post status: ${data.ORDER_STATUS}. Shipment status not updated.`,
        );
        await this.createHistoryLogs(shipment, payload, null, webhookLogId);
        return {
          ok: true,
          success: true,
          provider: "viettel_post",
          orderNumber: data.ORDER_NUMBER,
          status: data.ORDER_STATUS,
          message: `Status ${data.ORDER_STATUS} has no mapping, shipment status not updated`,
        };
      }

      // Không thay đổi trạng thái
      if (shipment.status === mappedStatus) {
        this.logger.log(
          `Shipment status is already ${mappedStatus}, skipping update`,
        );
        await this.createHistoryLogs(
          shipment,
          payload,
          mappedStatus,
          webhookLogId,
        );
        return {
          ok: true,
          success: true,
          provider: "viettel_post",
          orderNumber: data.ORDER_NUMBER,
          status: data.ORDER_STATUS,
          mappedStatus,
          message: "Status unchanged, history logged",
        };
      }

      // Update trong transaction
      return await this.dataSource.transaction(
        async (manager: EntityManager) => {
          const oldStatus = shipment.status;

          await manager.update(OrderShipmentEntity, shipment.id, {
            status: mappedStatus,
          });

          await this.createHistoryLogsInTransaction(
            manager,
            shipment,
            payload,
            oldStatus,
            mappedStatus,
            webhookLogId,
          );

          this.logger.log(
            `Updated shipment ${shipment.id} status from ${oldStatus} to ${mappedStatus} (Viettel Post)`,
          );

          return {
            ok: true,
            success: true,
            provider: "viettel_post",
            orderNumber: data.ORDER_NUMBER,
            status: data.ORDER_STATUS,
            mappedStatus,
            shipmentId: shipment.id,
          };
        },
      );
    } catch (error) {
      this.logger.error(
        `Failed to process Viettel Post webhook: ${error.message}`,
        error.stack,
      );
      return { ok: false, error: error.message };
    }
  }

  private async createHistoryLogs(
    shipment: OrderShipmentEntity,
    payload: ViettelPostWebhookJob["payload"],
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

  private async createHistoryLogsInTransaction(
    manager: EntityManager,
    shipment: OrderShipmentEntity,
    payload: ViettelPostWebhookJob["payload"],
    oldStatus: ShipmentStatus,
    newStatus: ShipmentStatus | null,
    webhookLogId?: string,
  ): Promise<void> {
    const data = payload.DATA;
    const shipmentHistoryRepo = manager.getRepository(
      OrderShipmentHistoryEntity,
    );
    const orderHistoryRepo = manager.getRepository(OrderHistoryEntity);

    const description = newStatus
      ? `Nhận thông báo Viettel Post: Trạng thái ${data.ORDER_STATUS} (${newStatus})`
      : `Nhận thông báo Viettel Post: ${data.ORDER_STATUS}`;

    await shipmentHistoryRepo.save(
      shipmentHistoryRepo.create({
        shipmentId: shipment.id,
        action: newStatus
          ? ShipmentHistoryAction.STATUS_CHANGED
          : ShipmentHistoryAction.UPDATED,
        oldStatus: newStatus ? oldStatus : undefined,
        newStatus: newStatus || undefined,
        description,
        changes: {
          orderNumber: data.ORDER_NUMBER,
          orderStatus: data.ORDER_STATUS,
          statusName: data.STATUS_NAME,
          note: data.NOTE,
          moneyCollection: data.MONEY_COLLECTION,
          moneyTotal: data.MONEY_TOTAL,
          moneyTotalFee: data.MONEY_TOTALFEE,
          moneyTotalVat: data.MONEY_TOTALVAT,
          locationCurrently: data.LOCALION_CURRENTLY || data.LOCATION_CURRENTLY,
          expectedDelivery: data.EXPECTED_DELIVERY,
          expectedDeliveryDate: data.EXPECTED_DELIVERY_DATE,
          employeeName: data.EMPLOYEE_NAME,
          employeePhone: data.EMPLOYEE_PHONE,
          isReturning: data.IS_RETURNING,
          reasonCode: data.REASON_CODE,
          receiverFullname: data.RECEIVER_FULLNAME,
          webhookLogId,
        },
        source: ShipmentHistorySource.WEBHOOK,
      }),
    );

    if (shipment.orderId) {
      await orderHistoryRepo.save(
        orderHistoryRepo.create({
          orderId: shipment.orderId,
          action: newStatus
            ? OrderHistoryAction.STATUS_CHANGED
            : OrderHistoryAction.UPDATED,
          oldStatus: newStatus ? oldStatus : undefined,
          newStatus: newStatus || undefined,
          description: `Viettel Post cập nhật vận đơn ${data.ORDER_NUMBER}: ${description}`,
          changes: {
            shipmentId: shipment.id,
            trackingNumber: data.ORDER_NUMBER,
            providerStatus: data.ORDER_STATUS,
            providerStatusName: data.STATUS_NAME,
            webhookLogId,
          },
          source: ShipmentHistorySource.WEBHOOK,
        }),
      );
    }
  }
}
