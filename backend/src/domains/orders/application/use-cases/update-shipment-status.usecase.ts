import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { OrderStatus, ShipmentHistorySource, ShipmentStatus } from "src/shared/enums/order.enums";
import { DataSource, EntityManager } from "typeorm";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderEntity } from "../../domain/entities/order.entity";
import { UpdateShipmentStatusDto } from "../dto/update-shipment-status.dto";
import { mapShipmentStatusToOrderStatus } from "../utils/shipment-to-order-status-mapper.utils";
import { CreateOrderHistoryUseCase } from "./create-order-history.usecase";
import { TelesaleProducer } from "src/interfaces/queue/producers/telesale.producer";
import { TelesalesTaskEntity } from "src/domains/telesales/domain/entities/telesales-task.entity";

@Injectable()
export class UpdateShipmentStatusUseCase {
  private readonly logger = new Logger(UpdateShipmentStatusUseCase.name);

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly createOrderHistory: CreateOrderHistoryUseCase,
    private readonly telesaleProducer: TelesaleProducer,
  ) { }

  async execute(
    id: string,
    userId: string,
    dto: UpdateShipmentStatusDto,
  ): Promise<OrderShipmentEntity> {
    let orderId: string | null = null;
    let newOrderStatus: OrderStatus | null = null;
    let shouldEnqueueTelesale = false;

    let updatedShipment: OrderShipmentEntity;

    try {
      updatedShipment = await this.dataSource.transaction(async (manager: EntityManager) => {
        // Query shipment trong transaction context để đảm bảo đọc được data mới nhất
        const shipmentRepo = manager.getRepository(OrderShipmentEntity);
        const shipment = await shipmentRepo.findOne({
          where: { id },
          relations: ["order"],
        });

        if (!shipment) {
          throw new NotFoundException(`Shipment with id ${id} not found`);
        }

        // Kiểm tra nếu status không thay đổi
        if (shipment.status === dto.status) {
          throw new BadRequestException(`Shipment status is already ${dto.status}`);
        }

        if (!shipment.orderId || !shipment.order) {
          throw new BadRequestException(`Shipment has no order id`);
        }

        // Lưu trạng thái cũ để ghi log
        const oldStatus = shipment.status;
        const order = shipment.order;
        const oldOrderStatus = order.orderStatus;
        orderId = order.id;

        // Update shipment status
        const shipmentUpdates: Partial<OrderShipmentEntity> = {
          status: dto.status,
          needCheck: false,
        };

        await manager.update(OrderShipmentEntity, id, shipmentUpdates);

        // Update order status nếu shipment này là currentShipment của order
        const shouldUpdateOrder = order.currentShipmentId === shipment.id && dto.status !== null;

        if (shouldUpdateOrder) {
          // Nếu quay trở về trạng thái DRAFT thì set order status về CONFIRMED
          if (dto.status === ShipmentStatus.DRAFT) {
            // Update order status
            await manager.update(OrderEntity, order.id, {
              orderStatus: OrderStatus.CONFIRMED,
              updatedBy: userId,
            });
            newOrderStatus = OrderStatus.CONFIRMED;
          } else {
            const mappedOrderStatus = mapShipmentStatusToOrderStatus(dto.status);
            if (mappedOrderStatus) {
              // Update order status
              await manager.update(OrderEntity, order.id, {
                orderStatus: mappedOrderStatus,
                updatedBy: userId,
              });
              newOrderStatus = mappedOrderStatus;
              shouldEnqueueTelesale = true;

              if (mappedOrderStatus !== OrderStatus.CONFIRMED) {
                await manager.update(TelesalesTaskEntity, { orderId: order.id }, { isEditable: false });
              }
            }
          }
        }

        // Ghi log thay đổi trạng thái cho cả shipment và order
        await this.createOrderHistory.executeInTransaction(manager, {
          shipment,
          oldStatus,
          newStatus: dto.status,
          oldOrderStatus,
          newOrderStatus,
          source: ShipmentHistorySource.INTERNAL,
          userId,
        });

        // Query lại shipment trong transaction context để đảm bảo trả về data đã update
        const result = await shipmentRepo.findOne({
          where: { id },
          relations: ["order", "items"],
        });

        if (!result) {
          throw new NotFoundException(
            `Shipment with id ${id} not found after update`,
          );
        }

        return result;
      });
    } catch (error: any) {
      // Transaction đã tự động rollback, log error và rethrow
      this.logger.error(
        `Failed to update shipment status for id ${id}: ${error.message}`,
        error.stack,
      );
      throw error;
    }

    // Sau khi transaction thành công, thực hiện các side effects
    if (shouldEnqueueTelesale && orderId) {
      try {
        await this.telesaleProducer.enqueueUpdateTaskByOrder({ orderId });
      } catch (error: any) {
        this.logger.warn(
          `Failed to enqueue telesale update by order for ${orderId}: ${error.message}`,
        );
      }
    }

    return updatedShipment;
  }
}
