import { Inject, Injectable } from "@nestjs/common";
import { OrderRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderRepository } from "../../domain/repositories/order.repository.interface";

@Injectable()
export class DeleteOrderUseCase {
  constructor(
    @Inject(OrderRepositoryToken)
    private readonly orderRepository: IOrderRepository,
  ) {}

  async execute(id: string): Promise<void> {
    await this.orderRepository.delete(id);
  }
}

