import { Injectable, Logger } from "@nestjs/common";
import { mapShippingProviderStatus } from "src/domains/orders/application/utils/status-mapping.utils";
import { GHNWebhookJob } from "src/interfaces/queue-webhook/interfaces/shipping-webhook";
import { GHN_ACTIONS } from "src/shared/value-objects/queue.constants";
import { IGHNActionExecutor } from "../ghn-actions/ghn-action-executor.interface";
import { WebhookActionResult } from "src/interfaces/queue-webhook/interfaces/webhook-action-result.type";
import { ProcessShippingWebhookUseCase } from "src/domains/orders/application/use-cases/process-shipping-webhook.usecase";
import { ShippingWebhookHandlerService } from "src/interfaces/queue-webhook/services/shipping-webhook-handler.service";
import { OrderShipmentEntity } from "src/domains/orders/domain/entities/order-shipment.entity";

// "lost"
// "delivered"
// "return_transporting"
// "picking"
// "delivering"
// "returned"
// "waiting_to_return"
// "return"
// "storing"
// "money_collect_picking"
// "delivery_fail"
// "returning"
// "ready_to_pick"
// "picked"
// "transporting"
// "cancel"
// "money_collect_delivering"

@Injectable()
export class GHNSwitchStatusExecutor implements IGHNActionExecutor {
  private readonly logger = new Logger(GHNSwitchStatusExecutor.name);
  readonly type = GHN_ACTIONS.GHN_SWITCH_STATUS;

  constructor(
    private readonly processShippingWebhook: ProcessShippingWebhookUseCase,
    private readonly handlerService: ShippingWebhookHandlerService,
  ) {}

  async execute(payload: {
    shipment: OrderShipmentEntity;
    ghnPayload: GHNWebhookJob["payload"];
    webhookLogId?: string;
    startTime: number;
  }): Promise<WebhookActionResult> {
    const { shipment, ghnPayload, webhookLogId } = payload;

    try {
      // Validate shipment có orderId
      if (!shipment.orderId) {
        this.logger.warn(
          `Shipment ${shipment.id} (tracking: ${ghnPayload.OrderCode}) has no orderId, skipping processing`,
        );
        return {
          success: true,
          description: "Shipment has no orderId, skipping processing",
          metadata: {
            action: "skipped_no_order_id",
            reason: "Shipment has no orderId (mismatch)",
            shipmentId: shipment.id,
            trackingNumber: ghnPayload.OrderCode,
          },
        };
      }

      // Map GHN status sang internal status
      const statusMapping = mapShippingProviderStatus("ghn", ghnPayload.Status);

      // Parse time từ webhook
      const webhookTime = this.handlerService.parseWebhookTime(
        "ghn",
        ghnPayload.Time,
      );

      // Build webhook metadata
      const webhookMetadata = {
        ghnOrderCode: ghnPayload.OrderCode,
        ghnDescription: ghnPayload.Description,
        ghnTime: ghnPayload.Time,
        ghnType: ghnPayload.Type,
        ghnWarehouse: ghnPayload.Warehouse,
        ghnShipperName: ghnPayload.ShipperName,
        ghnShipperPhone: ghnPayload.ShipperPhone,
        ghnReason: ghnPayload.Reason,
        ghnReasonCode: ghnPayload.ReasonCode,
        ghnTotalFee: ghnPayload.TotalFee,
        ghnCODAmount: ghnPayload.CODAmount,
      };

      // Process webhook (update status + enqueue telesale job nếu cần)
      const result = await this.processShippingWebhook.execute({
        trackingNumber: ghnPayload.OrderCode,
        providerName: "GHN",
        providerStatus: ghnPayload.Status,
        providerStatusLabel: statusMapping.mappedStatusLabel,
        mappedStatus: statusMapping.mappedStatus,
        webhookTime,
        webhookLogId,
        webhookMetadata,
      });

      // Convert result sang WebhookActionResult
      if (!result.ok) {
        return {
          success: false,
          isError: true,
          errors: [
            {
              type: "switch_status",
              message: result.error || "Failed to update shipment status",
            },
          ],
          metadata: {
            action: "update_failed",
            trackingNumber: ghnPayload.OrderCode,
            shipmentId: result.shipmentId,
            orderId: result.orderId,
          },
        };
      }

      return {
        success: true,
        description:
          result.message ||
          result.skippedReason ||
          "Status updated successfully",
        metadata: {
          action: result.skippedReason
            ? `skipped_${result.skippedReason.toLowerCase().replace(/\s+/g, "_")}`
            : "updated",
          trackingNumber: ghnPayload.OrderCode,
          shipmentId: result.shipmentId,
          orderId: result.orderId,
          statusUpdated: result.statusUpdated,
          orderStatusUpdated: result.orderStatusUpdated,
          mappedOrderStatus: result.mappedOrderStatus,
          telesaleJobEnqueued: result.telesaleJobEnqueued,
        },
      };
    } catch (error: any) {
      this.logger.error(
        `Failed to process switch_status: ${error.message}`,
        error.stack,
      );

      return {
        success: false,
        isError: true,
        errors: [
          {
            type: "switch_status",
            message: `Failed to process switch_status: ${error.message || "Unknown error"}`,
            stack: error.stack,
          },
        ],
      };
    }
  }
}
