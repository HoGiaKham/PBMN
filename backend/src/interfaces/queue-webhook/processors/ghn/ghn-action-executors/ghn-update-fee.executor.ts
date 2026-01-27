import { Injectable, Logger } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { ShipmentHistoryAction } from "src/domains/orders/application/utils/history-log-messages.utils";
import { OrderHistoryEntity } from "src/domains/orders/domain/entities/order-history.entity";
import { OrderShipmentHistoryEntity } from "src/domains/orders/domain/entities/order-shipment-history.entity";
import { OrderShipmentEntity } from "src/domains/orders/domain/entities/order-shipment.entity";
import { GHNWebhookJob } from "src/interfaces/queue-webhook/interfaces/shipping-webhook";
import { WebhookActionResult } from "src/interfaces/queue-webhook/interfaces/webhook-action-result.type";
import { OrderHistoryAction, ShipmentHistorySource } from "src/shared/enums/order.enums";
import { GHN_ACTIONS } from "src/shared/value-objects/queue.constants";
import { DataSource, EntityManager } from "typeorm";
import { IGHNActionExecutor } from "../ghn-actions/ghn-action-executor.interface";

@Injectable()
export class GHNUpdateFeeExecutor implements IGHNActionExecutor {
  private readonly logger = new Logger(GHNUpdateFeeExecutor.name);
  readonly type = GHN_ACTIONS.GHN_UPDATE_FEE;

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) { }

  async execute(payload: {
    shipment: OrderShipmentEntity;
    ghnPayload: GHNWebhookJob["payload"];
    webhookLogId?: string;
    startTime: number;
  }): Promise<WebhookActionResult> {
    const { shipment, ghnPayload } = payload;

    try {
      // Lấy metadata hiện tại hoặc tạo mới
      const currentMetadata = shipment.metadata || {};

      // Update fee information trong metadata
      const updatedMetadata = {
        ...currentMetadata,
        fee: {
          totalFee: ghnPayload.TotalFee,
          codAmount: ghnPayload.CODAmount,
          updatedAt: ghnPayload.Time
            ? new Date(ghnPayload.Time).toISOString()
            : new Date().toISOString(),
        },
      };

      // Update shipment metadata trong transaction
      await this.dataSource.transaction(async (manager: EntityManager) => {
        await manager.update(OrderShipmentEntity, shipment.id, {
          metadata: updatedMetadata,
        });

        // Ghi log vào shipment history
        const shipmentHistoryRepo = manager.getRepository(
          OrderShipmentHistoryEntity,
        );

        await shipmentHistoryRepo.save({
          shipmentId: shipment.id,
          action: ShipmentHistoryAction.UPDATED,
          description: `Nhận thông báo cập nhật phí từ Giao hàng nhanh: Tổng phí ${ghnPayload.TotalFee}, COD ${ghnPayload.CODAmount}`,
          changes: {},
          source: ShipmentHistorySource.WEBHOOK,
        });

        // Ghi log vào order history nếu có order
        if (shipment.orderId) {
          const orderHistoryRepo = manager.getRepository(OrderHistoryEntity);
          await orderHistoryRepo.save({
            orderId: shipment.orderId,
            action: OrderHistoryAction.UPDATED,
            description: `Nhận thông báo cập nhật phí từ Giao hàng nhanh: Tổng phí ${ghnPayload.TotalFee}, COD ${ghnPayload.CODAmount}`,
            changes: {},
            source: ShipmentHistorySource.WEBHOOK,
          });
        }
      });

      return {
        success: true,
        description: `Fee updated successfully: TotalFee ${ghnPayload.TotalFee}, CODAmount ${ghnPayload.CODAmount}`,
        metadata: {
          action: "updated_fee",
          fee: {
            totalFee: ghnPayload.TotalFee,
            codAmount: ghnPayload.CODAmount,
            updated: true,
          },
        },
      };
    } catch (error: any) {
      this.logger.error(
        `Failed to handle update_fee: ${error.message}`,
        error.stack,
      );

      return {
        success: false,
        isError: true,
        errors: [
          {
            type: "update_fee",
            message: `Failed to handle update_fee: ${error.message || "Unknown error"}`,
            stack: error.stack,
          },
        ],
      };
    }
  }
}
