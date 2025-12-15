import { Injectable, Logger, Inject } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { Job } from "bullmq";
import { DataSource } from "typeorm";
import { GHNWebhookJob } from "src/interfaces/queue-webhook/interfaces/shipping-webhook";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { OrderShipmentRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderShipmentRepository } from "src/domains/orders/domain/repositories/order-shipment.repository.interface";
import { WebhookService } from "src/domains/webhook/webhook.service";
import { GHNActionExecutorRegistry } from "./ghn-actions/ghn-action-executor.registry";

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
    private readonly executorRegistry: GHNActionExecutorRegistry,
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

      // Xử lý theo Type - sử dụng executor registry
      const eventType = payload.Type;
      const executor = this.executorRegistry.get(eventType);

      if (!executor) {
        // Type không được hỗ trợ, chỉ log và return
        ghnExecutorMetadata.endTime = Date.now();
        ghnExecutorMetadata.duration = ghnExecutorMetadata.endTime - startTime;
        ghnExecutorMetadata.success = true;
        ghnExecutorMetadata.action = "skipped_unsupported_type";
        ghnExecutorMetadata.reason = `Type ${eventType} is not supported`;

        await this.updateWebhookLogMetadata(webhookLogId, webhookLog, ghnExecutorMetadata);

        return {
          ok: true,
          success: true,
          provider: "ghn",
          orderCode: payload.OrderCode,
          type: eventType,
          message: `Type ${eventType} is not supported`,
        };
      }

      // Gọi executor để xử lý
      const result = await executor.execute({
        shipment,
        ghnPayload: payload,
        webhookLogId,
        startTime,
      });

      // Merge metadata từ executor result vào ghnExecutorMetadata
      if (result.metadata) {
        Object.assign(ghnExecutorMetadata, result.metadata);
      }

      // Update webhook log với metadata
      ghnExecutorMetadata.endTime = Date.now();
      ghnExecutorMetadata.duration = ghnExecutorMetadata.endTime - startTime;
      ghnExecutorMetadata.success = result.success;

      if (result.success === false) {
        ghnExecutorMetadata.error = true;
        ghnExecutorMetadata.errors = result.errors;
      }

      await this.updateWebhookLogMetadata(webhookLogId, webhookLog, ghnExecutorMetadata);

      // Trả về kết quả
      if (result.success) {
        return {
          ok: true,
          success: true,
          provider: "ghn",
          orderCode: payload.OrderCode,
          type: eventType,
          message: result.description || "Action processed successfully",
        };
      } else {
        return {
          ok: false,
          success: false,
          provider: "ghn",
          orderCode: payload.OrderCode,
          type: eventType,
          error: result.errors?.[0]?.message || "Action processing failed",
        };
      }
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
