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
    return this.repository
      .createQueryBuilder("history")
      .select([
        "history.id",
        "history.shipmentId",
        "history.action",
        "history.oldStatus",
        "history.newStatus",
        "history.description",
        "history.changes",
        "history.source",
        "history.changedBy",
        "history.createdAt",
        "history.updatedAt",
      ])
      .leftJoin("history.changedByUser", "changedByUser")
      .addSelect(["changedByUser.id", "changedByUser.username", "changedByUser.fullName"])
      .where("history.shipmentId = :shipmentId", { shipmentId })
      .orderBy("history.createdAt", "ASC")
      .getMany();
  }

  async findByOrderId(orderId: string): Promise<OrderShipmentHistoryEntity[]> {
    // Lấy tất cả shipment history của các shipment thuộc order này
    return this.repository
      .createQueryBuilder("history")
      .select([
        "history.id",
        "history.shipmentId",
        "history.action",
        "history.oldStatus",
        "history.newStatus",
        "history.description",
        "history.changes",
        "history.source",
        "history.changedBy",
        "history.createdAt",
        "history.updatedAt",
      ])
      .innerJoin("history.shipment", "shipment")
      .leftJoin("history.changedByUser", "changedByUser")
      .addSelect(["changedByUser.id", "changedByUser.username", "changedByUser.fullName"])
      .where("shipment.orderId = :orderId", { orderId })
      .orderBy("history.createdAt", "ASC")
      .getMany();
  }

  async create(
    entity: Partial<OrderShipmentHistoryEntity>,
  ): Promise<OrderShipmentHistoryEntity> {
    const newEntity = this.repository.create(entity);
    return this.repository.save(newEntity);
  }
}
