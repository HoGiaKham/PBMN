import { Inject, Injectable } from "@nestjs/common";
import { OrderRepositoryToken } from "src/shared/tokens/di.tokens";
import { OrderEntity } from "../../domain/entities/order.entity";
import { IOrderRepository } from "../../domain/repositories/order.repository.interface";

@Injectable()
export class FindOrdersByCustomerIdUseCase {
  constructor(
    @Inject(OrderRepositoryToken)
    private readonly orderRepository: IOrderRepository,
  ) {}

  async execute(customerId: string): Promise<OrderEntity[]> {
    return this.orderRepository.findByCustomerId(customerId);
  }
}

