import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  ICustomerRepository,
  CUSTOMER_REPOSITORY_TOKEN,
} from "../../domain/repositories/customer.repository.interface";
import { UpdateCustomerDto } from "../dto/update-customer.dto";
import { CustomerEntity } from "../../domain/entities/customer.entity";

/**
 * Use case: Cập nhật customer
 */
@Injectable()
export class UpdateCustomerUseCase {
  constructor(
    @Inject(CUSTOMER_REPOSITORY_TOKEN)
    private readonly customerRepository: ICustomerRepository,
  ) {}

  async execute(id: string, dto: UpdateCustomerDto): Promise<CustomerEntity> {
    const customer = await this.customerRepository.findById(id);
    if (!customer) {
      throw new NotFoundException(`Customer with id ${id} not found`);
    }
    return this.customerRepository.update(id, dto);
  }
}

