import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { GHNWebhookJob } from "src/interfaces/queue-webhook/interfaces/shipping-webhook";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";
import {
  ShippingWebhookHandlerService,
  ShippingWebhookHandlerContext,
} from "src/interfaces/queue-webhook/services/shipping-webhook-handler.service";
import { GHNActionExecutorRegistry } from "./ghn-actions/ghn-action-executor.registry";

@Injectable()
export class GHNWebhookHandler implements IJobHandler<GHNWebhookJob> {
  private readonly logger = new Logger(GHNWebhookHandler.name);

  readonly key = JOBS.SHIPPING_WEBHOOK_GHN;

  constructor(
    private readonly handlerService: ShippingWebhookHandlerService,
    private readonly executorRegistry: GHNActionExecutorRegistry,
  ) {}

  /**
   * Job handler - Xử lý webhook từ GHN
   * - Tìm shipment theo OrderCode (tracking number)
   * - Phân biệt action theo Type và gọi executor tương ứng
   * - Ghi log vào webhook log metadata
   */
  async handle(job: Job<GHNWebhookJob>) {
    const { payload, webhookLogId } = job.data;
    const startTime = Date.now();
    const trackingNumber = payload.OrderCode;

    // Lấy webhook log
    const webhookLog = await this.handlerService.getWebhookLog(webhookLogId);

    // Khởi tạo context
    const context: ShippingWebhookHandlerContext = {
      webhookLogId,
      startTime,
      provider: "ghn",
      trackingNumber,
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
      // Tìm shipment
      const shipment = await this.handlerService.findShipment(trackingNumber);
      if (!shipment) {
        await this.handlerService.finalizeWebhookProcessingWithNotFound(
          context,
          webhookLog,
        );
        return { ok: false };
      }

      context.shipment = shipment;

      // Parse time từ webhook
      const webhookTime = this.handlerService.parseWebhookTime(
        "ghn",
        payload.Time,
      );
      context.webhookTime = webhookTime;

      // Xử lý theo Type - sử dụng executor registry
      const eventType = payload.Type;
      const executor = this.executorRegistry.get(eventType);

      if (!executor) {
        // Type không được hỗ trợ
        context.eventIdentifier = eventType;
        await this.handlerService.updateWebhookLogMetadata(
          context,
          webhookLog,
          true,
        );
        return { ok: true };
      }

      // Gọi executor để xử lý
      const result = await executor.execute({
        shipment,
        ghnPayload: payload,
        webhookLogId,
        startTime,
      });

      // Merge metadata từ executor result vào context
      if (result.metadata) {
        Object.assign(context, result.metadata);
      }

      context.eventIdentifier = eventType;

      // Update webhook log với metadata
      await this.handlerService.updateWebhookLogMetadata(
        context,
        webhookLog,
        result.success,
      );

      return { ok: result.success };
    } catch (error: any) {
      this.logger.error(
        `Failed to process GHN webhook: ${error.message}`,
        error.stack,
      );

      await this.handlerService.finalizeWebhookProcessingWithError(
        context,
        webhookLog,
        error,
      );

      return { ok: false };
    }
  }

}
