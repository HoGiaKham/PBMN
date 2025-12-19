import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { ViettelPostWebhookJob } from "src/interfaces/queue-webhook/interfaces/shipping-webhook";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { mapShippingProviderStatus } from "src/domains/orders/application/utils/status-mapping.utils";
import { ProcessShippingWebhookUseCase } from "src/domains/orders/application/use-cases/process-shipping-webhook.usecase";
import {
  ShippingWebhookHandlerService,
  ShippingWebhookHandlerContext,
} from "src/interfaces/queue-webhook/services/shipping-webhook-handler.service";

@Injectable()
export class ViettelPostWebhookHandler
  implements IJobHandler<ViettelPostWebhookJob>
{
  private readonly logger = new Logger(ViettelPostWebhookHandler.name);
  readonly key = JOBS.SHIPPING_WEBHOOK_VIETTEL_POST;

  constructor(
    private readonly processShippingWebhook: ProcessShippingWebhookUseCase,
    private readonly handlerService: ShippingWebhookHandlerService,
  ) {}

  /**
   * Job handler - Xử lý webhook từ Viettel Post
   * - Tìm shipment theo ORDER_NUMBER (tracking number)
   * - Map status sang internal ShipmentStatus
   * - Update nếu có mapping
   * - Ghi shipment history & order history với source WEBHOOK
   * {
    "DATA": {
      "ORDER_NUMBER": "129478852361",
      "ORDER_REFERENCE": "129478852361",
      "ORDER_STATUSDATE": "14/12/2025 22:35:33",
      "ORDER_STATUS": 104,
      "STATUS_NAME": "Giao cho Bưu tá đi nhận",
      "LOCALION_CURRENTLY": "HCM, HBHCTQ, Bưu cục Tân Quy - HCM - Hồ Chí Minh, 0364407769, 733011, XÃ TÂN THẠNH TÂY",
      "NOTE": "Phân công bưu tá nhận hàng",
      "MONEY_COLLECTION": 2790000,
      "MONEY_FEECOD": 0,
      "MONEY_TOTALFEE": 81485,
      "MONEY_TOTAL": 88004,
      "MONEY_TOTALVAT": 6519,
      "EXPECTED_DELIVERY": "Dịch vụ chưa quy định chỉ tiêu",
      "PRODUCT_WEIGHT": 22000,
      "ORDER_SERVICE": "VSL6",
      "ORDER_SERVICE_ADD": null,
      "ORDER_PAYMENT": 3,
      "EXPECTED_DELIVERY_DATE": null,
      "DETAIL": [],
      "VOUCHER_VALUE": 0,
      "MONEY_COLLECTION_ORIGIN": null,
      "EMPLOYEE_NAME": "Nguyễn Thanh Sang",
      "EMPLOYEE_PHONE": "84398977774",
      "IS_RETURNING": false,
      "POD": null,
      "REASON_CODE": null,
      "RECEIVER_FULLNAME": "Anh Tú Đức Phạm",
      "ORDER_NOTE": null,
      "GROUPADDRESS_ID": 0,
      "LOCATION_CURRENTLY": "HCM, HBHCTQ, Bưu cục Tân Quy - HCM - Hồ Chí Minh, 0364407769, 733011, XÃ TÂN THẠNH TÂY"
    },
    "TOKEN": "agrizen"
  }
   */
  async handle(job: Job<ViettelPostWebhookJob>) {
    const { payload, webhookLogId } = job.data;
    const data = payload.DATA;
    const startTime = Date.now();
    const trackingNumber = data.ORDER_NUMBER;

    // Lấy webhook log
    const webhookLog = await this.handlerService.getWebhookLog(webhookLogId);

    // Khởi tạo context
    const context: ShippingWebhookHandlerContext = {
      webhookLogId,
      startTime,
      provider: "viettel_post",
      trackingNumber,
      payload: {
        ORDER_NUMBER: data.ORDER_NUMBER,
        ORDER_REFERENCE: data.ORDER_REFERENCE,
        ORDER_STATUSDATE: data.ORDER_STATUSDATE,
        ORDER_STATUS: data.ORDER_STATUS,
        STATUS_NAME: data.STATUS_NAME,
        NOTE: data.NOTE,
        LOCATION_CURRENTLY: data.LOCALION_CURRENTLY || data.LOCATION_CURRENTLY,
        REASON_CODE: data.REASON_CODE,
        EMPLOYEE_NAME: data.EMPLOYEE_NAME,
        EMPLOYEE_PHONE: data.EMPLOYEE_PHONE,
        IS_RETURNING: data.IS_RETURNING,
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
        "viettel_post",
        data.ORDER_STATUS,
        data.STATUS_NAME,
      );

      context.mappedStatus = statusMapping.mappedStatus;
      context.providerStatus = String(data.ORDER_STATUS);
      context.providerStatusLabel = statusMapping.providerStatusLabel;

      // Parse time
      const webhookTime = this.handlerService.parseWebhookTime(
        "viettel_post",
        data.ORDER_STATUSDATE,
      );
      context.webhookTime = webhookTime;

      // Build reason delivery failed
      const reasonDeliveryFailed =
        data.REASON_CODE !== null && data.REASON_CODE !== undefined
          ? String(data.REASON_CODE)
          : data.NOTE || null;

      // Process webhook (update status + enqueue telesale job nếu cần)
      const result = await this.processShippingWebhook.execute({
        trackingNumber,
        providerName: "Viettel Post",
        providerStatus: String(data.ORDER_STATUS),
        providerStatusLabel: statusMapping.mappedStatusLabel,
        mappedStatus: statusMapping.mappedStatus,
        webhookTime,
        webhookLogId,
        webhookMetadata: this.buildMetadata(data),
        reasonDeliveryFailed,
      });

      // Finalize: tự động cập nhật context và ghi log
      await this.handlerService.finalizeWebhookProcessing(
        context,
        webhookLog,
        result,
        `ORDER_STATUS_${data.ORDER_STATUS}`,
      );

      return { ok: result.ok };
    } catch (error: any) {
      this.logger.error(
        `Failed to process Viettel Post webhook: ${error.message}`,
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

  private buildMetadata(data: ViettelPostWebhookJob["payload"]["DATA"]) {
    return {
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
      pod: data.POD,
      orderReference: data.ORDER_REFERENCE,
      orderPayment: data.ORDER_PAYMENT,
      groupAddressId: data.GROUPADDRESS_ID,
      service: data.ORDER_SERVICE,
      serviceAdd: data.ORDER_SERVICE_ADD,
      moneyCollectionOrigin: data.MONEY_COLLECTION_ORIGIN,
    };
  }
}
