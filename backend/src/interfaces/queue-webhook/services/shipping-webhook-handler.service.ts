import { Injectable, Logger, Inject } from "@nestjs/common";
import { OrderShipmentRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderShipmentRepository } from "src/domains/orders/domain/repositories/order-shipment.repository.interface";
import { GetWebhookLogByIdUseCase } from "src/domains/webhook/application/use-cases/get-webhook-log-by-id.usecase";
import { UpdateWebhookLogUseCase } from "src/domains/webhook/application/use-cases/update-webhook-log.usecase";
import { WebhookLog } from "src/domains/webhook/domain/models/webhook-log.model";
import { OrderShipmentEntity } from "src/domains/orders/domain/entities/order-shipment.entity";
import { ShipmentStatus } from "src/shared/enums/order.enums";
import { UpdateShipmentStatusByWebhookResult } from "src/domains/orders/application/dto/update-shipment-status-by-webhook.dto";

/**
 * Service để xử lý logic chung của shipping webhook handler
 * - Lấy webhook log
 * - Tìm shipment
 * - Quản lý metadata
 * - Update webhook log metadata
 */
export interface ShippingWebhookHandlerContext {
  webhookLogId?: string;
  startTime: number;
  provider: string;
  trackingNumber: string;
  payload: Record<string, unknown>;
  shipment?: OrderShipmentEntity | null;
  mappedStatus?: ShipmentStatus | null;
  providerStatus?: string | number;
  providerStatusLabel?: string | null;
  webhookTime?: Date;
  reasonDeliveryFailed?: string | null;
  updateResult?: any;
  telesaleJobEnqueued?: boolean;
  telesaleJobError?: string;
  error?: string;
  errorMessage?: string;
  errorStack?: string;
  eventIdentifier?: string; // Field để identify event (ví dụ: ORDER_STATUS, STATUS_ID, Type)
}

@Injectable()
export class ShippingWebhookHandlerService {
  private readonly logger = new Logger(ShippingWebhookHandlerService.name);

  constructor(
    @Inject(OrderShipmentRepositoryToken)
    private readonly shipmentRepository: IOrderShipmentRepository,
    private readonly getWebhookLogByIdUseCase: GetWebhookLogByIdUseCase,
    private readonly updateWebhookLogUseCase: UpdateWebhookLogUseCase,
  ) {}

  /**
   * Lấy webhook log từ webhookLogId
   */
  async getWebhookLog(webhookLogId?: string): Promise<WebhookLog | null> {
    if (!webhookLogId) {
      return null;
    }

    try {
      return await this.getWebhookLogByIdUseCase.execute(webhookLogId);
    } catch (error: any) {
      this.logger.warn(
        `Failed to get webhook log ${webhookLogId}: ${error.message}`,
      );
      return null;
    }
  }

  /**
   * Tìm shipment theo tracking number
   */
  async findShipment(
    trackingNumber: string,
  ): Promise<OrderShipmentEntity | null> {
    return await this.shipmentRepository.findByTrackingNumber(trackingNumber);
  }

  /**
   * Parse webhook time từ các provider khác nhau
   * @param provider - Tên provider: "viettel_post" | "ghtk" | "ghn"
   * @param timeValue - Giá trị time từ payload (string hoặc undefined)
   * @returns Date object hoặc new Date() nếu không có
   */
  parseWebhookTime(
    provider: "viettel_post" | "ghtk" | "ghn",
    timeValue?: string | null,
  ): Date {
    if (!timeValue) {
      return new Date();
    }

    switch (provider) {
      case "viettel_post":
        // Format: "20/12/2025 12:07:28" (DD/MM/YYYY HH:mm:ss)
        if (typeof timeValue === "string") {
          try {
            // Parse DD/MM/YYYY HH:mm:ss format
            const [datePart, timePart] = timeValue.split(" ");
            const [day, month, year] = datePart.split("/");
            // Convert to ISO format: YYYY-MM-DDTHH:mm:ss
            const isoString = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}T${timePart}`;
            return new Date(isoString);
          } catch (error) {
            this.logger.warn(
              `Failed to parse viettel_post time value: ${timeValue}`,
              error,
            );
            return new Date();
          }
        }
        return new Date();

      case "ghtk":
        // Format: ISO 8601 string "2025-12-18T14:02:33+07:00"
        return new Date(timeValue);

      case "ghn":
        // Format: ISO 8601 string
        return new Date(timeValue);

      default:
        return new Date();
    }
  }

  /**
   * Build handler metadata từ context
   */
  buildHandlerMetadata(
    context: ShippingWebhookHandlerContext,
  ): Record<string, any> {
    const metadata: Record<string, any> = {
      startTime: context.startTime,
      webhookLogId: context.webhookLogId,
      payload: context.payload,
    };

    if (context.shipment) {
      metadata.shipment = {
        shipmentId: context.shipment.id,
        trackingNumber: context.shipment.trackingNumber,
        currentStatus: context.shipment.status,
        statusChangedAt: context.shipment.statusChangedAt?.toISOString(),
        orderId: context.shipment.orderId,
        shippingProvider: context.shipment.shippingProvider,
      };
    }

    if (context.mappedStatus !== undefined) {
      metadata.mapping = {
        providerStatus: context.providerStatus,
        providerStatusLabel: context.providerStatusLabel,
        mappedStatus: context.mappedStatus,
      };
    }

    if (context.webhookTime) {
      metadata.webhookTime = context.webhookTime.toISOString();
    }

    if (context.updateResult) {
      metadata.updateResult = context.updateResult;
    }

    if (context.telesaleJobEnqueued !== undefined) {
      metadata.telesaleJobEnqueued = context.telesaleJobEnqueued;
      if (context.telesaleJobError) {
        metadata.telesaleJobError = context.telesaleJobError;
      }
    }

    return metadata;
  }

  /**
   * Finalize webhook processing: cập nhật context với result và ghi log
   * Method này tự động xử lý logging, handler chỉ cần gọi method này sau khi có result
   */
  async finalizeWebhookProcessing(
    context: ShippingWebhookHandlerContext,
    webhookLog: WebhookLog | null,
    result: UpdateShipmentStatusByWebhookResult,
    eventIdentifier?: string,
  ): Promise<void> {
    // Cập nhật context với result
    context.updateResult = {
      success: result.success,
      ok: result.ok,
      error: result.error,
      message: result.message,
      skippedReason: result.skippedReason,
      orderId: result.orderId,
    };
    if (eventIdentifier) {
      context.eventIdentifier = eventIdentifier;
    }

    // Ghi log
    await this.updateWebhookLogMetadata(context, webhookLog, result.ok);
  }

  /**
   * Finalize webhook processing với error
   */
  async finalizeWebhookProcessingWithError(
    context: ShippingWebhookHandlerContext,
    webhookLog: WebhookLog | null,
    error: Error,
  ): Promise<void> {
    context.error = error.message;
    context.errorMessage = error.message;
    context.errorStack = error.stack;

    await this.updateWebhookLogMetadata(context, webhookLog, false);
  }

  /**
   * Update webhook log metadata
   */
  async updateWebhookLogMetadata(
    context: ShippingWebhookHandlerContext,
    webhookLog: WebhookLog | null,
    success: boolean,
  ): Promise<void> {
    if (!context.webhookLogId) {
      return;
    }

    try {
      const handlerMetadata = this.buildHandlerMetadata(context);
      handlerMetadata.endTime = Date.now();
      handlerMetadata.duration = handlerMetadata.endTime - context.startTime;
      handlerMetadata.success = success;

      if (!success) {
        handlerMetadata.error = true;
        if (context.errorMessage) {
          handlerMetadata.errorMessage = context.errorMessage;
          handlerMetadata.errorStack = context.errorStack;
        }
        if (context.error) {
          handlerMetadata.error = context.error;
        }
      }

      // Lấy metadata hiện tại từ webhook log
      const currentMetadata = webhookLog?.metadata || {
        events: [],
        descriptions: [],
        isError: false,
        errors: [],
        handlerMetadata: {},
        executorMetadata: {},
      };

      // Đảm bảo events là array
      if (!Array.isArray(currentMetadata.events)) {
        currentMetadata.events = [];
      }

      // GHN sử dụng executorMetadata, các provider khác dùng handlerMetadata
      if (context.provider === "ghn") {
        if (!currentMetadata.executorMetadata) {
          currentMetadata.executorMetadata = {};
        }
      } else {
        if (!currentMetadata.handlerMetadata) {
          currentMetadata.handlerMetadata = {};
        }
      }

      // Thêm event vào mảng events nếu có eventIdentifier
      if (context.eventIdentifier) {
        currentMetadata.events.push(context.eventIdentifier);
      }

      // Đánh dấu có lỗi nếu handler thất bại
      if (!success) {
        currentMetadata.isError = true;
        if (!Array.isArray(currentMetadata.errors)) {
          currentMetadata.errors = [];
        }
        if (context.errorMessage) {
          currentMetadata.errors.push({
            message: context.errorMessage,
            stack: context.errorStack,
          });
        }
      }

      // Thêm handler metadata vào handlerMetadata hoặc executorMetadata
      if (context.provider === "ghn") {
        currentMetadata.executorMetadata["ghn-executor"] = handlerMetadata;
      } else {
        const handlerKey = `${context.provider}-handler`;
        currentMetadata.handlerMetadata[handlerKey] = handlerMetadata;
      }

      // Update webhook log với event field riêng và metadata
      await this.updateWebhookLogUseCase.execute(context.webhookLogId, {
        event: context.eventIdentifier || undefined,
        metadata: currentMetadata,
      });
    } catch (error: any) {
      this.logger.warn(
        `Failed to update webhook log metadata: ${error.message}`,
      );
      // Không throw error để không làm gián đoạn flow chính
    }
  }

  /**
   * Finalize webhook processing khi không tìm thấy shipment
   */
  async finalizeWebhookProcessingWithNotFound(
    context: ShippingWebhookHandlerContext,
    webhookLog: WebhookLog | null,
  ): Promise<void> {
    context.error = "Shipment not found";
    await this.updateWebhookLogMetadata(context, webhookLog, false);
  }
}
