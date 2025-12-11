import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  ICustomerRepository,
  CUSTOMER_REPOSITORY_TOKEN,
} from "../../domain/repositories/customer.repository.interface";

/**
 * Use case: Xóa customer
 */
@Injectable()
export class DeleteCustomerUseCase {
  constructor(
    @Inject(CUSTOMER_REPOSITORY_TOKEN)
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

