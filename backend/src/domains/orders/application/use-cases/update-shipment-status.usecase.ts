import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { ShipmentHistorySource } from "src/shared/enums/order.enums";
import { DataSource, EntityManager } from "typeorm";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderShipmentHistoryEntity } from "../../domain/entities/order-shipment-history.entity";
import { UpdateShipmentStatusDto } from "../dto/update-shipment-status.dto";
import {
  ShipmentHistoryAction,
  ShipmentHistoryLogMessage,
  formatShipmentHistoryMessage,
} from "../utils/shipment-history-log-messages.utils";

@Injectable()
export class UpdateShipmentStatusUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async execute(
    id: string,
    userId: string,
    dto: UpdateShipmentStatusDto,
  ): Promise<OrderShipmentEntity> {
    return await this.dataSource.transaction(async (manager: EntityManager) => {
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
        throw new BadRequestException(
          `Shipment status is already ${dto.status}`,
        );
      }

      // Lưu trạng thái cũ để ghi log
      const oldStatus = shipment.status;

      const shipmentUpdates: Partial<OrderShipmentEntity> = {
        status: dto.status,
      };

      await manager.update(OrderShipmentEntity, id, shipmentUpdates);

      // Query lại shipment trong transaction context để đảm bảo trả về data đã update
      const updatedShipment = await shipmentRepo.findOne({
        where: { id },
        relations: ["order", "items"],
      });
      if (!updatedShipment) {
        throw new NotFoundException(
          `Shipment with id ${id} not found after update`,
        );
      }

      // Ghi log thay đổi trạng thái
      const shipmentHistoryRepo = manager.getRepository(
        OrderShipmentHistoryEntity,
      );

      await shipmentHistoryRepo.save(
        shipmentHistoryRepo.create({
          shipmentId: id,
          action: ShipmentHistoryAction.STATUS_CHANGED,
          oldStatus: oldStatus,
          newStatus: dto.status,
          description: formatShipmentHistoryMessage(
            ShipmentHistoryLogMessage.STATUS_CHANGED,
            {
              oldStatus: oldStatus,
              newStatus: dto.status,
            },
          ),
          changes: {
            previousStatus: oldStatus,
            newStatus: dto.status,
            trackingNumber: shipment.trackingNumber,
          },
          changedBy: userId,
          source: ShipmentHistorySource.INTERNAL,
        }),
      );

      return updatedShipment;
    });
  }
}
