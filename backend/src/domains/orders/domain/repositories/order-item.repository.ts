import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { OrderItemEntity } from "../entities/order-item.entity";
import { IOrderItemRepository } from "./order-item.repository.interface";

@Injectable()
export class OrderItemRepository implements IOrderItemRepository {
  constructor(
    @InjectRepository(OrderItemEntity)
    private readonly repository: Repository<OrderItemEntity>,
  ) {}

  async findByOrderId(orderId: string): Promise<OrderItemEntity[]> {
    return this.repository.find({
      where: { orderId },
    });
  }

  async create(data: Partial<OrderItemEntity>): Promise<OrderItemEntity> {
    const item = this.repository.create(data);
    return this.repository.save(item);
  }

  async createMany(data: Partial<OrderItemEntity>[]): Promise<OrderItemEntity[]> {
    const items = this.repository.create(data);
    return this.repository.save(items);
  }

  async deleteByOrderId(orderId: string): Promise<void> {
    await this.repository.delete({ orderId });
  }
}

