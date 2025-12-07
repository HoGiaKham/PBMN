import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { OrderStatus, ShipmentStatus } from "src/shared/enums/order.enums";
import { DataSource, EntityManager } from "typeorm";
import { OrderEntity } from "../../domain/entities/order.entity";
import { UpdateOrderStatusDto } from "../dto/update-order-status.dto";

@Injectable()
export class UpdateOrderStatusUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) { }

  async execute(id: string, userId: string, dto: UpdateOrderStatusDto): Promise<OrderEntity> {
    return await this.dataSource.transaction(async (manager: EntityManager) => {
      // Query order trong transaction context để đảm bảo đọc được data mới nhất
      const orderRepo = manager.getRepository(OrderEntity);
      const order = await orderRepo.findOne({
        where: { id },
        relations: ["currentShipment"],
      });

      if (!order) {
        throw new NotFoundException(`Order with id ${id} not found`);
      }

      if (dto.orderStatus === OrderStatus.NEW && order.currentShipment?.status !== ShipmentStatus.DRAFT) {
        throw new BadRequestException(`Đơn hàng hiện tại đã được vận đơn.`);
      }

      const orderUpdates: Partial<OrderEntity> = {
        orderStatus: dto.orderStatus,
        updatedBy: userId,
      };

      await manager.update(OrderEntity, id, orderUpdates);

      // Query lại order trong transaction context để đảm bảo trả về data đã update
      const updatedOrder = await orderRepo.findOne({ where: { id } });
      if (!updatedOrder) {
        throw new NotFoundException(`Order with id ${id} not found after update`);
      }

      return updatedOrder;
    });
  }
}

