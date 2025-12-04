import { OrderItemEntity } from "../entities/order-item.entity";

export interface IOrderItemRepository {
  findByOrderId(orderId: string): Promise<OrderItemEntity[]>;

  create(data: Partial<OrderItemEntity>): Promise<OrderItemEntity>;

  createMany(data: Partial<OrderItemEntity>[]): Promise<OrderItemEntity[]>;

  update(id: string, data: Partial<OrderItemEntity>): Promise<OrderItemEntity>;

  deleteByOrderId(orderId: string): Promise<void>;
}

