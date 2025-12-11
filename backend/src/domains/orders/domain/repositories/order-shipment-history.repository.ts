import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { OrderShipmentHistoryEntity } from "../entities/order-shipment-history.entity";
import { IOrderShipmentHistoryRepository } from "./order-shipment-history.repository.interface";

@Injectable()
export class OrderShipmentHistoryRepository
  implements IOrderShipmentHistoryRepository
{
  constructor(
    @InjectRepository(OrderShipmentHistoryEntity)
    private readonly repository: Repository<OrderShipmentHistoryEntity>,
  ) {}

  async findByShipmentId(
    shipmentId: string,
  ): Promise<OrderShipmentHistoryEntity[]> {
    return this.repository.find({
      where: { shipmentId },
      order: { createdAt: "ASC" },
    });
  }

  async create(
    entity: Partial<OrderShipmentHistoryEntity>,
  ): Promise<OrderShipmentHistoryEntity> {
    const newEntity = this.repository.create(entity);
    return this.repository.save(newEntity);
  }
}
