import { OrderHistoryEntity } from "../entities/order-history.entity";

export interface IOrderHistoryRepository {
  findByOrderId(orderId: string): Promise<OrderHistoryEntity[]>;
  create(entity: Partial<OrderHistoryEntity>): Promise<OrderHistoryEntity>;
}

