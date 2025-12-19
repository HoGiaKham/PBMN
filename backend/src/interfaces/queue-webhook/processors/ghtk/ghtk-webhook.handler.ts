import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { GHTKWebhookJob } from "src/interfaces/queue-webhook/interfaces/shipping-webhook";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { mapShippingProviderStatus } from "src/domains/orders/application/utils/status-mapping.utils";
import { ProcessShippingWebhookUseCase } from "src/domains/orders/application/use-cases/process-shipping-webhook.usecase";
import {
  ShippingWebhookHandlerService,
  ShippingWebhookHandlerContext,
} from "src/interfaces/queue-webhook/services/shipping-webhook-handler.service";

/**
 * GHTK Webhook Handler
 *
 * Quy chuẩn xử lý shipping webhook:
 * 1. Lấy webhook log từ webhookLogId (nếu có)
 * 2. Tìm shipment/order bằng tracking code từ payload (label_id hoặc tracking_id)
 * 3. Map status từ provider sang internal ShipmentStatus
 * 4. Update shipment status nếu có mapping
 * 5. Ghi metadata và update webhook log trong quá trình xử lý
 *
 * GHTK Webhook Payload Structure:
 * {
 *   "label_id": "S21178843.BO.MT17-04-N03.1619615140",
 *   "tracking_id": 1619615140,
 *   "partner_id": "38800",
 *   "status_id": 5,
 *   "action_time": "2025-12-18T14:02:33+07:00",
 *   "reason_code": "",
 *   "reason": "",
 *   "weight": 12,
 *   "fee": 66000,
 *   "pick_money": 1440000,
 *   "return_part_package": 0,
 *   "return_fee": 0
 * }
 *
 * GHTK Status Mapping:
 * -1: Hủy đơn hàng -> CANCELLED
 * 1: Chưa tiếp nhận -> PENDING
 * 2: Đã tiếp nhận -> PENDING
 * 3: Đã lấy hàng/Đã nhập kho -> PICKED
 * 4: Đã điều phối giao hàng/Đang giao hàng -> DELIVERING
 * 5: Đã giao hàng/Chưa đối soát -> DELIVERED
 * 6: Đã đối soát -> DELIVERED
 * 7: Không lấy được hàng -> FAILED_DELIVERY
 * 8: Hoãn lấy hàng -> PENDING
 * 9: Không giao được hàng -> FAILED_DELIVERY
 * 10: Delay giao hàng -> DELIVERING
 * 11: Đã đối soát công nợ trả hàng -> RETURNED
 * 12: Đã điều phối lấy hàng/Đang lấy hàng -> PICKING
 * 13: Đơn hàng bồi hoàn -> RETURNED
 * 20: Đang trả hàng (COD cầm hàng đi trả) -> RETURNING
 * 21: Đã trả hàng (COD đã trả xong hàng) -> RETURNED
 * 123: Shipper báo đã lấy hàng -> PICKED
 * 127: Shipper báo không lấy được hàng -> FAILED_DELIVERY
 * 128: Shipper báo delay lấy hàng -> PENDING
 * 45: Shipper báo đã giao hàng -> DELIVERED
 * 49: Shipper báo không giao được giao hàng -> FAILED_DELIVERY
 * 410: Shipper báo delay giao hàng -> DELIVERING
 */
@Injectable()
export class GHTKWebhookHandler implements IJobHandler<GHTKWebhookJob> {
  private readonly logger = new Logger(GHTKWebhookHandler.name);

  readonly key = JOBS.SHIPPING_WEBHOOK_GHTK;

  constructor(
    private readonly processShippingWebhook: ProcessShippingWebhookUseCase,
    private readonly handlerService: ShippingWebhookHandlerService,
  ) {}

  /**
   * Job handler - Xử lý webhook từ GHTK
   * - Tìm shipment theo label_id hoặc tracking_id (tracking number)
   * - Map status sang internal ShipmentStatus
   * - Update nếu có mapping
   * - Ghi shipment history & order history với source WEBHOOK
   */
  async handle(job: Job<GHTKWebhookJob>) {
    const { payload, webhookLogId } = job.data;
    const startTime = Date.now();
    const trackingNumber = String(payload.tracking_id);

    // Lấy webhook log
    const webhookLog = await this.handlerService.getWebhookLog(webhookLogId);

    // Khởi tạo context
    const context: ShippingWebhookHandlerContext = {
      webhookLogId,
      startTime,
      provider: "ghtk",
      trackingNumber,
      payload: {
        label_id: payload.label_id,
        tracking_id: payload.tracking_id,
        partner_id: payload.partner_id,
        status_id: payload.status_id,
        action_time: payload.action_time,
        reason_code: payload.reason_code,
        reason: payload.reason,
        weight: payload.weight,
        fee: payload.fee,
        pick_money: payload.pick_money,
        return_part_package: payload.return_part_package,
        return_fee: payload.return_fee,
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

      // Map status
      const statusMapping = mapShippingProviderStatus(
        "ghtk",
        payload.status_id,
      );

      context.mappedStatus = statusMapping.mappedStatus;
      context.providerStatus = String(payload.status_id);
      context.providerStatusLabel = statusMapping.providerStatusLabel;

      // Parse time
      const webhookTime = this.handlerService.parseWebhookTime(
        "ghtk",
        payload.action_time,
      );
      context.webhookTime = webhookTime;

      // Build reason delivery failed
      const reasonDeliveryFailed =
        payload.reason_code || payload.reason || null;

      // Process webhook (update status + enqueue telesale job nếu cần)
      const result = await this.processShippingWebhook.execute({
        trackingNumber,
        providerName: "GHTK",
        providerStatus: String(payload.status_id),
        providerStatusLabel: statusMapping.mappedStatusLabel,
        mappedStatus: statusMapping.mappedStatus,
        webhookTime,
        webhookLogId,
        webhookMetadata: this.buildMetadata(payload),
        reasonDeliveryFailed,
      });

      // Finalize: tự động cập nhật context và ghi log
      await this.handlerService.finalizeWebhookProcessing(
        context,
        webhookLog,
        result,
        `STATUS_ID_${payload.status_id}`,
      );

      return { ok: result.ok };
    } catch (error: any) {
      this.logger.error(
        `Failed to process GHTK webhook: ${error.message}`,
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

  /**
   * Build metadata từ GHTK payload để lưu vào shipment history
   */
  private buildMetadata(payload: GHTKWebhookJob["payload"]) {
    return {
      labelId: payload.label_id,
      trackingId: payload.tracking_id,
      partnerId: payload.partner_id,
      statusId: payload.status_id,
      actionTime: payload.action_time,
      reasonCode: payload.reason_code,
      reason: payload.reason,
      weight: payload.weight,
      fee: payload.fee,
      pickMoney: payload.pick_money,
      returnPartPackage: payload.return_part_package,
      returnFee: payload.return_fee,
    };
  }
}
