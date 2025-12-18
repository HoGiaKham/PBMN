import { Injectable, Logger } from "@nestjs/common";
import { ShipmentStatus } from "src/shared/enums/order.enums";
import { UpdateShipmentStatusByWebhookUseCase } from "./update-shipment-status-by-webhook.usecase";
import {
  ProcessShippingWebhookDto,
  ProcessShippingWebhookResult,
} from "../dto/process-shipping-webhook.dto";
import { TelesaleProducer } from "src/interfaces/queue/producers/telesale.producer";

/**
 * Use case để xử lý shipping webhook
 * - Update shipment status
 * - Enqueue telesale job khi DELIVERED
 */

@Injectable()
export class ProcessShippingWebhookUseCase {
  private readonly logger = new Logger(ProcessShippingWebhookUseCase.name);

  constructor(
    private readonly updateShipmentStatusByWebhook: UpdateShipmentStatusByWebhookUseCase,
    private readonly telesaleProducer: TelesaleProducer,
  ) {}

  /**
   * Xử lý shipping webhook:
   * 1. Update shipment status
   * 2. Nếu DELIVERED và có orderId -> enqueue telesale job
   */
  async execute(
    dto: ProcessShippingWebhookDto,
  ): Promise<ProcessShippingWebhookResult> {
    // Update shipment status
    const result = await this.updateShipmentStatusByWebhook.execute(dto);

    // Nếu update thành công và status là DELIVERED -> enqueue job cập nhật task theo order
    if (
      result.success &&
      result.orderId &&
      dto.mappedStatus === ShipmentStatus.DELIVERED
    ) {
      try {
        await this.telesaleProducer.enqueueUpdateTaskByOrder({
          orderId: result.orderId,
        });
        return {
          ...result,
          telesaleJobEnqueued: true,
        };
      } catch (err: any) {
        this.logger.warn(
          `Failed to enqueue telesale update by order for ${result.orderId}: ${err.message}`,
        );
        return {
          ...result,
          telesaleJobEnqueued: false,
          telesaleJobError: err.message,
        };
      }
    }

    return result;
  }
}

