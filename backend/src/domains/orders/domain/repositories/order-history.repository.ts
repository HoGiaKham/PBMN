import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { OrderHistoryEntity } from "../entities/order-history.entity";
import { IOrderHistoryRepository } from "./order-history.repository.interface";

@Injectable()
export class OrderHistoryRepository implements IOrderHistoryRepository {
  constructor(
    @InjectRepository(OrderHistoryEntity)
    private readonly repository: Repository<OrderHistoryEntity>,
  ) {}

  async findByOrderId(orderId: string): Promise<OrderHistoryEntity[]> {
    return this.repository
      .createQueryBuilder("history")
      .select([
        "history.id",
        "history.orderId",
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
      .leftJoin("history.changer", "changer")
      .addSelect(["changer.id", "changer.username", "changer.fullName"])
      .where("history.orderId = :orderId", { orderId })
      .orderBy("history.createdAt", "ASC")
      .getMany();
  }

  async create(
    entity: Partial<OrderHistoryEntity>,
  ): Promise<OrderHistoryEntity> {
    const newEntity = this.repository.create(entity);
    return this.repository.save(newEntity);
  }
}
