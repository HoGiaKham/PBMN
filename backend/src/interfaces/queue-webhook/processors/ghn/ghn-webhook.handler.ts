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
import { WebhookService } from "src/domains/webhook/webhook.service";

@Injectable()
export class GHNWebhookHandler implements IJobHandler<GHNWebhookJob> {
  private readonly logger = new Logger(GHNWebhookHandler.name);

  readonly key = JOBS.SHIPPING_WEBHOOK_GHN;

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @Inject(OrderShipmentRepositoryToken)
    private readonly shipmentRepository: IOrderShipmentRepository,
    private readonly webhookService: WebhookService,
  ) { }

  /**
   * Job handler - Xử lý webhook từ GHN
   * - Tìm shipment theo OrderCode (tracking number)
   * - Map GHN status sang internal status
   * - Update shipment status nếu có mapping
   * - Ghi log vào shipment history và order history
   */
  async handle(job: Job<GHNWebhookJob>) {
    const { payload, webhookLogId } = job.data;
    const startTime = Date.now();

    // Lấy webhook log trước khi xử lý để merge metadata sau
    let webhookLog: any = null;
    if (webhookLogId) {
      try {
        webhookLog = await this.webhookService.getWebhookLogById(webhookLogId);
      } catch (error: any) {
        this.logger.warn(`Failed to get webhook log ${webhookLogId}: ${error.message}`);
      }
    }

    // Khởi tạo metadata object cho ghn-executor
    const ghnExecutorMetadata: Record<string, any> = {
      startTime,
      webhookLogId,
      payload: {
        OrderCode: payload.OrderCode,
        Status: payload.Status,
        Description: payload.Description,
        Time: payload.Time,
        Type: payload.Type,
        Warehouse: payload.Warehouse,
        ShipperName: payload.ShipperName,
        ShipperPhone: payload.ShipperPhone,
        Reason: payload.Reason,
        ReasonCode: payload.ReasonCode,
        TotalFee: payload.TotalFee,
        CODAmount: payload.CODAmount,
      },
    };

    try {

      // Tìm shipment theo tracking number (OrderCode)
      const shipment = await this.shipmentRepository.findByTrackingNumber(
        payload.OrderCode,
      );

      if (!shipment) {

        // Log vào metadata
        ghnExecutorMetadata.endTime = Date.now();
        ghnExecutorMetadata.duration = ghnExecutorMetadata.endTime - startTime;
        ghnExecutorMetadata.success = false;
        ghnExecutorMetadata.error = "Shipment not found";
        ghnExecutorMetadata.trackingNumber = payload.OrderCode;

        // Update webhook log với metadata
        await this.updateWebhookLogMetadata(webhookLogId, webhookLog, ghnExecutorMetadata);

        return {
          ok: false,
          error: `Shipment not found for tracking number: ${payload.OrderCode}`,
          provider: "ghn",
          orderCode: payload.OrderCode,
          status: payload.Status,
        };
      }

      // Log thông tin shipment vào metadata
      ghnExecutorMetadata.shipment = {
        shipmentId: shipment.id,
        trackingNumber: shipment.trackingNumber,
        currentStatus: shipment.status,
        statusChangedAt: shipment.statusChangedAt?.toISOString(),
        orderId: shipment.orderId,
        shippingProvider: shipment.shippingProvider,
      };

      // Parse time từ webhook
      const webhookTime = payload.Time ? new Date(payload.Time) : new Date();
      ghnExecutorMetadata.webhookTime = webhookTime.toISOString();

      // Xử lý theo Type
      const eventType = payload.Type;

      // Xử lý update_fee
      if (eventType === "update_fee") {
        return await this.handleUpdateFee(
          shipment,
          payload,
          webhookLogId,
          webhookLog,
          ghnExecutorMetadata,
          startTime,
        );
      }

      // Chỉ xử lý update status khi Type là "switch_status"
      if (eventType !== "switch_status") {
        // Type không phải switch_status, chỉ log và return
        ghnExecutorMetadata.endTime = Date.now();
        ghnExecutorMetadata.duration = ghnExecutorMetadata.endTime - startTime;
        ghnExecutorMetadata.success = true;
        ghnExecutorMetadata.action = "skipped_unsupported_type";
        ghnExecutorMetadata.reason = `Type ${eventType} is not supported for status update`;

        await this.createHistoryLogs(shipment, payload, null, webhookLogId);
        await this.updateWebhookLogMetadata(webhookLogId, webhookLog, ghnExecutorMetadata);

        return {
          ok: true,
          success: true,
          provider: "ghn",
          orderCode: payload.OrderCode,
          type: eventType,
          message: `Type ${eventType} is not supported for status update`,
        };
      }

      // Kiểm tra nếu webhook time cũ hơn statusChangedAt hiện tại thì không update, chỉ ghi log
      if (shipment.statusChangedAt && webhookTime < shipment.statusChangedAt) {

        // Log vào metadata
        ghnExecutorMetadata.endTime = Date.now();
        ghnExecutorMetadata.duration = ghnExecutorMetadata.endTime - startTime;
        ghnExecutorMetadata.success = true;
        ghnExecutorMetadata.action = "skipped_old_time";
        ghnExecutorMetadata.reason = "Webhook time is older than current statusChangedAt";

        await this.createHistoryLogs(shipment, payload, null, webhookLogId);

        // Update webhook log với metadata
        await this.updateWebhookLogMetadata(webhookLogId, webhookLog, ghnExecutorMetadata);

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
      ghnExecutorMetadata.mapping = {
        ghnStatus: payload.Status,
        mappedStatus: mappedStatus || null,
        hasMapping: !!mappedStatus,
      };

      if (!mappedStatus) {

        // Log vào metadata
        ghnExecutorMetadata.endTime = Date.now();
        ghnExecutorMetadata.duration = ghnExecutorMetadata.endTime - startTime;
        ghnExecutorMetadata.success = true;
        ghnExecutorMetadata.action = "skipped_no_mapping";
        ghnExecutorMetadata.reason = `Status ${payload.Status} has no mapping`;

        // Vẫn ghi log nhưng không update status
        await this.createHistoryLogs(shipment, payload, null, webhookLogId);

        // Update webhook log với metadata
        await this.updateWebhookLogMetadata(webhookLogId, webhookLog, ghnExecutorMetadata);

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

        // Log vào metadata
        ghnExecutorMetadata.endTime = Date.now();
        ghnExecutorMetadata.duration = ghnExecutorMetadata.endTime - startTime;
        ghnExecutorMetadata.success = true;
        ghnExecutorMetadata.action = "skipped_no_change";
        ghnExecutorMetadata.reason = "Status unchanged";
        ghnExecutorMetadata.shipmentStatus = {
          oldStatus: shipment.status,
          newStatus: mappedStatus,
          changed: false,
        };

        // Vẫn ghi log để track webhook
        await this.createHistoryLogs(
          shipment,
          payload,
          mappedStatus,
          webhookLogId,
        );

        // Update webhook log với metadata
        await this.updateWebhookLogMetadata(webhookLogId, webhookLog, ghnExecutorMetadata);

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

      // Log thông tin order vào metadata
      if (order) {
        ghnExecutorMetadata.order = {
          orderId: order.id,
          currentOrderStatus: order.orderStatus,
          currentShipmentId: order.currentShipmentId,
          statusChangedAt: order.statusChangedAt?.toISOString(),
        };
      }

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

      // Log thông tin decision vào metadata
      ghnExecutorMetadata.decision = {
        shouldUpdateOrder,
        shouldUpdateOrderStatus,
        mappedOrderStatus: mappedOrderStatus || null,
        webhookTimeValid: !order?.statusChangedAt || webhookTime >= order.statusChangedAt,
      };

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

          // Log kết quả thành công vào metadata
          ghnExecutorMetadata.endTime = Date.now();
          ghnExecutorMetadata.duration = ghnExecutorMetadata.endTime - startTime;
          ghnExecutorMetadata.success = true;
          ghnExecutorMetadata.action = "updated";
          ghnExecutorMetadata.shipmentStatus = {
            oldStatus,
            newStatus: mappedStatus,
            changed: true,
          };
          if (shouldUpdateOrderStatus && order) {
            ghnExecutorMetadata.orderStatus = {
              oldStatus: oldOrderStatus,
              newStatus: mappedOrderStatus,
              changed: true,
            };
          }
          ghnExecutorMetadata.result = {
            shipmentId: shipment.id,
            orderId: order?.id,
            orderStatusUpdated: shouldUpdateOrderStatus,
          };

          // Update webhook log với metadata
          await this.updateWebhookLogMetadata(webhookLogId, webhookLog, ghnExecutorMetadata);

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
    } catch (error: any) {
      this.logger.error(
        `Failed to process GHN webhook: ${error.message}`,
        error.stack,
      );

      // Log lỗi vào metadata
      ghnExecutorMetadata.endTime = Date.now();
      ghnExecutorMetadata.duration = ghnExecutorMetadata.endTime - startTime;
      ghnExecutorMetadata.success = false;
      ghnExecutorMetadata.error = true;
      ghnExecutorMetadata.errorMessage = error.message;
      ghnExecutorMetadata.errorStack = error.stack;

      // Update webhook log với metadata lỗi
      await this.updateWebhookLogMetadata(webhookLogId, webhookLog, ghnExecutorMetadata);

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

  /**
   * Xử lý update_fee webhook
   */
  private async handleUpdateFee(
    shipment: OrderShipmentEntity,
    payload: GHNWebhookJob["payload"],
    webhookLogId: string | undefined,
    webhookLog: any,
    ghnExecutorMetadata: Record<string, any>,
    startTime: number,
  ): Promise<any> {
    try {
      // Lấy metadata hiện tại hoặc tạo mới
      const currentMetadata = shipment.metadata || {};
      
      // Update fee information trong metadata
      const updatedMetadata = {
        ...currentMetadata,
        fee: {
          totalFee: payload.TotalFee,
          codAmount: payload.CODAmount,
          updatedAt: payload.Time ? new Date(payload.Time).toISOString() : new Date().toISOString(),
        },
      };

      // Update shipment metadata trong transaction
      return await this.dataSource.transaction(async (manager: EntityManager) => {
        await manager.update(OrderShipmentEntity, shipment.id, {
          metadata: updatedMetadata,
        });

        // Ghi log vào shipment history
        const shipmentHistoryRepo = manager.getRepository(OrderShipmentHistoryEntity);
        await shipmentHistoryRepo.save(
          shipmentHistoryRepo.create({
            shipmentId: shipment.id,
            action: ShipmentHistoryAction.UPDATED,
            description: `Nhận thông báo cập nhật phí từ GHN: Tổng phí ${payload.TotalFee}, COD ${payload.CODAmount}`,
            changes: {
              ghnOrderCode: payload.OrderCode,
              ghnType: payload.Type,
              ghnTotalFee: payload.TotalFee,
              ghnCODAmount: payload.CODAmount,
              ghnTime: payload.Time,
              webhookLogId: webhookLogId,
            },
            source: ShipmentHistorySource.WEBHOOK,
          }),
        );

        // Ghi log vào order history nếu có order
        if (shipment.orderId) {
          const orderHistoryRepo = manager.getRepository(OrderHistoryEntity);
          await orderHistoryRepo.save(
            orderHistoryRepo.create({
              orderId: shipment.orderId,
              action: OrderHistoryAction.UPDATED,
              description: `Nhận thông báo cập nhật phí từ GHN cho vận đơn ${payload.OrderCode}: Tổng phí ${payload.TotalFee}, COD ${payload.CODAmount}`,
              changes: {
                shipmentId: shipment.id,
                trackingNumber: payload.OrderCode,
                ghnType: payload.Type,
                ghnTotalFee: payload.TotalFee,
                ghnCODAmount: payload.CODAmount,
                ghnTime: payload.Time,
                webhookLogId: webhookLogId,
              },
              source: ShipmentHistorySource.WEBHOOK,
            }),
          );
        }

        // Log kết quả thành công vào metadata
        ghnExecutorMetadata.endTime = Date.now();
        ghnExecutorMetadata.duration = ghnExecutorMetadata.endTime - startTime;
        ghnExecutorMetadata.success = true;
        ghnExecutorMetadata.action = "updated_fee";
        ghnExecutorMetadata.fee = {
          totalFee: payload.TotalFee,
          codAmount: payload.CODAmount,
          updated: true,
        };

        // Update webhook log với metadata
        await this.updateWebhookLogMetadata(webhookLogId, webhookLog, ghnExecutorMetadata);

        return {
          ok: true,
          success: true,
          provider: "ghn",
          orderCode: payload.OrderCode,
          type: payload.Type,
          totalFee: payload.TotalFee,
          codAmount: payload.CODAmount,
          message: "Fee updated successfully",
        };
      });
    } catch (error: any) {
      this.logger.error(
        `Failed to handle update_fee webhook: ${error.message}`,
        error.stack,
      );

      // Log lỗi vào metadata
      ghnExecutorMetadata.endTime = Date.now();
      ghnExecutorMetadata.duration = ghnExecutorMetadata.endTime - startTime;
      ghnExecutorMetadata.success = false;
      ghnExecutorMetadata.error = true;
      ghnExecutorMetadata.errorMessage = error.message;
      ghnExecutorMetadata.errorStack = error.stack;

      // Update webhook log với metadata lỗi
      await this.updateWebhookLogMetadata(webhookLogId, webhookLog, ghnExecutorMetadata);

      return { ok: false, error: error.message };
    }
  }

  /**
   * Helper method để update webhook log metadata
   * Merge metadata hiện có với ghn-executor metadata
   */
  private async updateWebhookLogMetadata(
    webhookLogId: string | undefined,
    webhookLog: any,
    ghnExecutorMetadata: Record<string, any>,
  ): Promise<void> {
    if (!webhookLogId) {
      return;
    }

    try {
      // Lấy metadata hiện tại từ webhook log
      const currentMetadata = webhookLog?.metadata || {
        events: [],
        descriptions: [],
        isError: false,
        errors: [],
        executorMetadata: {},
      };

      // Đảm bảo events là array
      if (!Array.isArray(currentMetadata.events)) {
        currentMetadata.events = [];
      }

      // Đảm bảo executorMetadata là object
      if (!currentMetadata.executorMetadata) {
        currentMetadata.executorMetadata = {};
      }

      // Lấy Type từ payload (truyền trực tiếp, không cần check thêm cho GHN)
      const eventType = ghnExecutorMetadata?.payload?.Type;

      // Thêm event vào mảng events  
      if (eventType) {
        currentMetadata.events.push(eventType);
      }

      // Thêm ghn-executor metadata vào executorMetadata
      currentMetadata.executorMetadata["ghn-executor"] = ghnExecutorMetadata;

      // Update webhook log với event field riêng và metadata
      await this.webhookService.updateWebhookLog(webhookLogId, {
        event: eventType || null, // event là field riêng, không nằm trong metadata
        metadata: currentMetadata,
      });
    } catch (error: any) {
      this.logger.warn(
        `Failed to update webhook log metadata: ${error.message}`,
      );
      // Không throw error để không làm gián đoạn flow chính
    }
  }
}
