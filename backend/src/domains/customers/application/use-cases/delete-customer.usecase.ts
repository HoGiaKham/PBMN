import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { ICustomerRepository } from "../../domain/repositories/customer.repository.interface";
import { CustomerRepositoryToken } from "src/shared/tokens/di.tokens";

/**
 * Use case: Xóa customer
 */
@Injectable()
export class DeleteCustomerUseCase {
  constructor(
    @Inject(CustomerRepositoryToken)
    private readonly customerRepository: ICustomerRepository,
  ) {}

  async execute(id: string): Promise<void> {
    const customer = await this.customerRepository.findById(id);
    if (!customer) {
      throw new NotFoundException(`Customer with id ${id} not found`);
    }
    await this.customerRepository.delete(id);
  }
}
