import { Inject, Injectable } from "@nestjs/common";
import { IOrderRepository } from "../../domain/repositories/order.repository.interface";
import { OrderRepositoryToken } from "src/shared/tokens/di.tokens";

export interface CheckCustomerHasOrderParams {
  phones?: Array<{ international?: string; national?: string; raw?: string }>;
  conversationId?: string;
}

/**
 * Use case: Check xem customer có order COMPLETED hay không dựa trên phones hoặc conversationId
 * Chỉ check order có status = COMPLETED (đã hoàn tất)
 * Query nhanh, chỉ return boolean
 */
@Injectable()
export class CheckCustomerHasOrderUseCase {
  constructor(
    @Inject(OrderRepositoryToken)
    private readonly orderRepository: IOrderRepository,
  ) {}

  /**
   * Execute use case
   * @param params Object chứa mảng phones và/hoặc conversationId
   * @returns true nếu có order completed (theo phones HOẶC conversationId), false nếu không
   */
  async execute(params: CheckCustomerHasOrderParams): Promise<boolean> {
    const { phones, conversationId } = params;

    // Phải có ít nhất 1 trong 2
    if ((!phones || phones.length === 0) && !conversationId) {
      return false;
    }

    return this.orderRepository.hasOrderByPhonesOrConversationId(
      phones,
      conversationId,
    );
  }
}
