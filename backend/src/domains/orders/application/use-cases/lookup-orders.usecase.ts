
import { Inject, Injectable } from "@nestjs/common";
import { OrderRepositoryToken } from "src/shared/tokens/di.tokens";
import { OrderEntity } from "../../domain/entities/order.entity";
import { LookupOrdersDto } from "../dto/lookup-orders.dto";
import { IOrderRepository } from "../../domain/repositories/order.repository.interface";

@Injectable()
export class LookupOrdersUseCase {
  constructor(
    @Inject(OrderRepositoryToken)
    private readonly orderRepository: IOrderRepository,
  ) {}

  async execute(params: LookupOrdersDto): Promise<OrderEntity[]> {
    return this.orderRepository.lookupOrders({
      phone: params.phone,
      psid: params.psid,
      conversationId: params.conversationId,
    });
  }
}

