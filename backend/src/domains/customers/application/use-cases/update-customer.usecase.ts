import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { ICustomerRepository } from "../../domain/repositories/customer.repository.interface";
import { CustomerRepositoryToken } from "src/shared/tokens/di.tokens";
import { UpdateCustomerDto } from "../dto/update-customer.dto";
import { CustomerEntity } from "../../domain/entities/customer.entity";

/**
 * Use case: Cập nhật customer
 */
@Injectable()
export class UpdateCustomerUseCase {
  constructor(
    @Inject(CustomerRepositoryToken)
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
