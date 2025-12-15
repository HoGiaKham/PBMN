import { Inject, Injectable } from "@nestjs/common";
import { OrderHistoryRepositoryToken } from "src/shared/tokens/di.tokens";
import { OrderShipmentHistoryRepositoryToken } from "src/shared/tokens/di.tokens";
import { OrderHistoryEntity } from "../../domain/entities/order-history.entity";
import { OrderShipmentHistoryEntity } from "../../domain/entities/order-shipment-history.entity";
import { IOrderHistoryRepository } from "../../domain/repositories/order-history.repository.interface";
import { IOrderShipmentHistoryRepository } from "../../domain/repositories/order-shipment-history.repository.interface";

export interface OrderHistoryResponse {
  orderHistory: OrderHistoryEntity[];
  shipmentHistory: OrderShipmentHistoryEntity[];
}

@Injectable()
export class FindOrderHistoryUseCase {
  constructor(
    @Inject(OrderHistoryRepositoryToken)
    private readonly orderHistoryRepository: IOrderHistoryRepository,
    @Inject(OrderShipmentHistoryRepositoryToken)
    private readonly shipmentHistoryRepository: IOrderShipmentHistoryRepository,
  ) {}

  async execute(orderId: string): Promise<OrderHistoryResponse> {
    const [orderHistory, shipmentHistory] = await Promise.all([
      this.orderHistoryRepository.findByOrderId(orderId),
      this.shipmentHistoryRepository.findByOrderId(orderId),
    ]);

    return {
      orderHistory,
      shipmentHistory,
    };
  }
}

