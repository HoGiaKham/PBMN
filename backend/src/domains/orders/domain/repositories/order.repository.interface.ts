import { OrderEntity } from "../entities/order.entity";

export interface IOrderRepository {
  findAll(params: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
  }): Promise<{
    data: OrderEntity[];
    total: number;
    page: number;
    limit: number;
  }>;

  findById(id: string): Promise<OrderEntity | null>;

  findByConversationId(conversationId: string): Promise<OrderEntity[]>;

  findByCustomerId(customerId: string): Promise<OrderEntity[]>;

  lookupOrders(params: {
    phone?: string;
    psid?: string;
    conversationId?: string;
  }): Promise<OrderEntity[]>;

  create(data: Partial<OrderEntity>): Promise<OrderEntity>;

  update(id: string, data: Partial<OrderEntity>): Promise<OrderEntity>;

  delete(id: string): Promise<void>;

  getStatistics(params: {
    search?: string;
  }): Promise<Array<{ status: string; count: string }>>;

  getDashboardStats(params: {
    start: Date;
    end: Date;
  }): Promise<{
    orderCount: string;
    totalAmount: string;
    productCount: string;
  }>;
}

