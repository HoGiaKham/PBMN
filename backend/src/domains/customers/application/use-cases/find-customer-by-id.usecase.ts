import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  ICustomerRepository,
  CUSTOMER_REPOSITORY_TOKEN,
} from "../../domain/repositories/customer.repository.interface";
import { CustomerEntity } from "../../domain/entities/customer.entity";

/**
 * Use case: Lấy customer theo ID
 */
@Injectable()
export class FindCustomerByIdUseCase {
  constructor(
    @Inject(CUSTOMER_REPOSITORY_TOKEN)
    private readonly customerRepository: ICustomerRepository,
  ) {}

  async execute(id: string): Promise<CustomerEntity> {
    const customer = await this.customerRepository.findById(id);
    if (!customer) {
      throw new NotFoundException(`Customer with id ${id} not found`);
    }
    return customer;
  }
}

