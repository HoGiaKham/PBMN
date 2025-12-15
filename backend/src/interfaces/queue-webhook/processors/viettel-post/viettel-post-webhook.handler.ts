import { Injectable, Inject, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { ViettelPostWebhookJob } from "src/interfaces/queue-webhook/interfaces/shipping-webhook";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { OrderShipmentRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderShipmentRepository } from "src/domains/orders/domain/repositories/order-shipment.repository.interface";
import {
  mapViettelPostStatusToShipmentStatus,
  getShipmentStatusLabel,
} from "src/domains/orders/application/utils/status-mapping.utils";
import { UpdateShipmentStatusByWebhookUseCase } from "src/domains/orders/application/use-cases/update-shipment-status-by-webhook.usecase";
import { TelesaleProducer } from "src/interfaces/queue/producers/telesale.producer";
import { ShipmentStatus } from "src/shared/enums/order.enums";

@Injectable()
export class ViettelPostWebhookHandler
  implements IJobHandler<ViettelPostWebhookJob>
{
  private readonly logger = new Logger(ViettelPostWebhookHandler.name);
  readonly key = JOBS.SHIPPING_WEBHOOK_VIETTEL_POST;

  constructor(
    @Inject(OrderShipmentRepositoryToken)
    private readonly shipmentRepository: IOrderShipmentRepository,
    private readonly updateShipmentStatusByWebhook: UpdateShipmentStatusByWebhookUseCase,
    private readonly telesaleProducer: TelesaleProducer,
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
    try {
      const { payload, webhookLogId } = job.data;
      const data = payload.DATA;

      // Kiểm tra shipment có tồn tại không (use case sẽ xử lý, nhưng để trả về error message rõ ràng hơn)
      const shipment = await this.shipmentRepository.findByTrackingNumber(
        data.ORDER_NUMBER,
      );

      if (!shipment) {
        return {
          ok: false,
          error: `Shipment not found for tracking number: ${data.ORDER_NUMBER}`,
          provider: "viettel_post",
          orderNumber: data.ORDER_NUMBER,
          status: data.ORDER_STATUS,
        };
      }

      // Map Viettel Post status sang internal status
      const mappedStatus = mapViettelPostStatusToShipmentStatus(
        data.ORDER_STATUS,
      );
      const mappedStatusLabel = mappedStatus ? getShipmentStatusLabel(mappedStatus) : (data.STATUS_NAME || null);

      // Parse time
      const webhookTime =
        data.ORDER_STATUSDATE && typeof data.ORDER_STATUSDATE === "string"
          ? new Date(data.ORDER_STATUSDATE.replace(" ", "T"))
          : new Date();

      // Build reason delivery failed
      const reasonDeliveryFailed =
        data.REASON_CODE !== null && data.REASON_CODE !== undefined
          ? String(data.REASON_CODE)
          : data.NOTE || null;

      // Gọi use case để update status
      const result = await this.updateShipmentStatusByWebhook.execute({
        trackingNumber: data.ORDER_NUMBER,
        providerName: "Viettel Post",
        providerStatus: String(data.ORDER_STATUS),
        providerStatusLabel: mappedStatusLabel,
        mappedStatus,
        webhookTime,
        webhookLogId,
        webhookMetadata: this.buildMetadata(data),
        reasonDeliveryFailed,
      });

      // Nếu update thành công và status là DELIVERED -> enqueue job cập nhật task theo order
      if (result.success && result.orderId && mappedStatus === ShipmentStatus.DELIVERED) {
        try {
          await this.telesaleProducer.enqueueUpdateTaskByOrder({
            orderId: result.orderId,
          });
        } catch (err: any) {
          this.logger.warn(
            `Failed to enqueue telesale update by order for ${result.orderId}: ${err.message}`,
          );
        }
      }

      return {
        ok: result.ok,
        success: result.success,
        error: result.error,
        provider: "viettel_post",
        orderNumber: data.ORDER_NUMBER,
        status: data.ORDER_STATUS,
        mappedStatus,
        message: result.message || result.skippedReason,
      };
    } catch (error: any) {
      this.logger.error(
        `Failed to process Viettel Post webhook: ${error.message}`,
        error.stack,
      );
      return { ok: false, error: error?.message || "Unknown error" };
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
