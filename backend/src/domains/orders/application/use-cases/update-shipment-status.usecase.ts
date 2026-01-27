import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { TelesalesTaskEntity } from "src/domains/telesales/domain/entities/telesales-task.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { TelesaleProducer } from "src/interfaces/queue/producers/telesale.producer";
import { OrderHistoryAction, OrderStatus, ShipmentHistorySource, ShipmentStatus } from "src/shared/enums/order.enums";
import { DataSource, EntityManager } from "typeorm";
import { OrderShipmentHistoryEntity } from "../../domain/entities/order-shipment-history.entity";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderEntity } from "../../domain/entities/order.entity";
import { UpdateShipmentStatusDto } from "../dto/update-shipment-status.dto";
import { ShipmentHistoryAction } from "../utils/history-log-messages.utils";
import { mapShipmentStatusToOrderStatus } from "../utils/shipment-to-order-status-mapper.utils";
import { getShipmentStatusLabel } from "../utils/status-mapping.utils";
import { OrderHistoryEntity } from "../../domain/entities/order-history.entity";

// Cập nhật trạng thái vận đơn
@Injectable()
export class UpdateShipmentStatusUseCase {
  private readonly logger = new Logger(UpdateShipmentStatusUseCase.name);

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
     private readonly telesaleProducer: TelesaleProducer,
  ) { }

  async execute(
    id: string,
    user: User,
    dto: UpdateShipmentStatusDto,
  ): Promise<OrderShipmentEntity> {
    let orderId: string | null = null;
    let newOrderStatus: OrderStatus | null = null;
    let shouldEnqueueTelesale = false;
    let updatedShipment: OrderShipmentEntity;
    const userId = user.id;
    const userName = user.username;
    const userFullName = user.fullName;

    try {
      updatedShipment = await this.dataSource.transaction(async (manager: EntityManager) => {
        // Query shipment trong transaction context để đảm bảo đọc được data mới nhất
        const shipmentRepo = manager.getRepository(OrderShipmentEntity);
        const shipmentHistoryRepo = manager.getRepository(OrderShipmentHistoryEntity);
        const orderHistoryRepo = manager.getRepository(OrderHistoryEntity);

        const shipment = await shipmentRepo.findOne({
          where: { id },
          relations: ["order"],
        });

        if (!shipment) {
          throw new NotFoundException(`Không tìm thấy vận đơn cho đơn hàng hiện tại`);
        }

        // Kiểm tra nếu status không thay đổi
        if (shipment.status === dto.status) {
          throw new BadRequestException(`Trạng thái vận đơn đã là ${getShipmentStatusLabel(dto.status)}`);
        }

        if (!shipment.orderId || !shipment.order) {
          throw new BadRequestException(`Vận đơn không có đơn hàng liên kết`);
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
            // Cập nhật trạng thái đơn hàng về CONFIRMED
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

            await orderHistoryRepo.save({
              orderId: order.id,
              action: OrderHistoryAction.STATUS_CHANGED,
              description: `Nhân viên ${userFullName} (${userName}) đã cập nhật trạng thái đơn hàng #${order.orderNumber}`,
              changes: {
                status: {
                  old: oldOrderStatus,
                  new: newOrderStatus,
                },
              },
              changedBy: userId,
              source: ShipmentHistorySource.INTERNAL,
            });
          }
        }

        // Lưu lịch sử thay đổi trạng thái vận đơn
        await shipmentHistoryRepo.save({
          shipmentId: shipment.id,
          action: ShipmentHistoryAction.UPDATED,
          description: `Nhân viên ${userFullName} (${userName}) đã cập nhật trạng thái vận đơn ${shipment.trackingNumber}`,
          changes: {
            status: {
              old: oldStatus,
              new: newOrderStatus,
            },
          },
          source: ShipmentHistorySource.INTERNAL,
          changedBy: userId,
        });

        // Query lại shipment trong transaction context để đảm bảo trả về data đã update
        const result = await shipmentRepo.findOne({
          where: { id },
          relations: ["order", "items"],
        });

        if (!result) {
          throw new NotFoundException(`Không tìm thấy vận đơn sau khi cập nhật trạng thái`);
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

    // Sau khi transaction thành công, thực hiện các enqueue job task liên quan đến tác nghiệp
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
