import { Inject, Injectable } from "@nestjs/common";
import { OrderRepositoryToken } from "src/shared/tokens/di.tokens";
import {
  OrderStatisticsResponse,
  OrderStatisticsItem,
} from "../dto/order-statistics-response.dto";
import { GetOrderStatisticsDto } from "../dto/get-order-statistics.dto";
import { IOrderRepository } from "../../domain/repositories/order.repository.interface";

@Injectable()
export class GetOrderStatisticsUseCase {
  constructor(
    @Inject(OrderRepositoryToken)
    private readonly orderRepository: IOrderRepository,
  ) {}

  async execute(
    payload: GetOrderStatisticsDto,
  ): Promise<OrderStatisticsResponse> {
    const results = await this.orderRepository.getStatistics({
      search: payload.search,
      customerSearch: payload.customerSearch,
      orderSearch: payload.orderSearch,
      shipmentSearch: payload.shipmentSearch,
    });

    const statistics: OrderStatisticsItem[] = results.map((item) => ({
      status: item.status,
      count: parseInt(item.count, 10),
    }));

    const total = statistics.reduce((sum, item) => sum + item.count, 0);

    return { statistics, total };
  }
}
