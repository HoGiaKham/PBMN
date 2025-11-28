import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { OrderShipmentEntity } from "../entities/order-shipment.entity";
import { IOrderShipmentRepository } from "./order-shipment.repository.interface";

@Injectable()
export class OrderShipmentRepository implements IOrderShipmentRepository {
  constructor(
    @InjectRepository(OrderShipmentEntity)
    private readonly repository: Repository<OrderShipmentEntity>,
  ) {}

  async findById(id: string): Promise<OrderShipmentEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ["order", "history"],
    });
  }

  async findByOrderId(orderId: string): Promise<OrderShipmentEntity[]> {
    return this.repository.find({
      where: { orderId },
      relations: ["history"],
      order: { createdAt: "DESC" },
    });
  }

  async findByTrackingNumber(trackingNumber: string): Promise<OrderShipmentEntity | null> {
    return this.repository.findOne({
      where: { trackingNumber },
      relations: ["order", "history"],
    });
  }

  async create(entity: Partial<OrderShipmentEntity>): Promise<OrderShipmentEntity> {
    const newEntity = this.repository.create(entity);
    return this.repository.save(newEntity);
  }

  async update(id: string, entity: Partial<OrderShipmentEntity>): Promise<void> {
    await this.repository.update(id, entity);
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}

