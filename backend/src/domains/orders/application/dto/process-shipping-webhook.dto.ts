import {
  UpdateShipmentStatusByWebhookDto,
  UpdateShipmentStatusByWebhookResult,
} from "./update-shipment-status-by-webhook.dto";

/**
 * DTO cho ProcessShippingWebhookUseCase
 */
export type ProcessShippingWebhookDto = UpdateShipmentStatusByWebhookDto;

/**
 * Result cho ProcessShippingWebhookUseCase
 */
export interface ProcessShippingWebhookResult
  extends UpdateShipmentStatusByWebhookResult {
  telesaleJobEnqueued?: boolean;
  telesaleJobError?: string;
}
