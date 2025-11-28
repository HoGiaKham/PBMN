import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { OrderRepositoryToken } from "src/shared/tokens/di.tokens";
import { OrderEntity } from "../../domain/entities/order.entity";
import { IOrderRepository } from "../../domain/repositories/order.repository.interface";

@Injectable()
export class FindOrderByIdUseCase {
  constructor(
    @Inject(OrderRepositoryToken)
    private readonly orderRepository: IOrderRepository,
  ) {}

  async execute(id: string): Promise<OrderEntity> {
    const order = await this.orderRepository.findById(id);
    if (!order) {
      throw new NotFoundException(`Order with id ${id} not found`);
    }
    return order;
  }
}

