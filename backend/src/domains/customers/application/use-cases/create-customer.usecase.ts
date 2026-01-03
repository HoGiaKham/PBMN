import { Inject, Injectable } from "@nestjs/common";
import { ICustomerRepository } from "../../domain/repositories/customer.repository.interface";
import { CustomerRepositoryToken } from "src/shared/tokens/di.tokens";
import { CreateCustomerDto } from "../dto/create-customer.dto";
import { CustomerEntity } from "../../domain/entities/customer.entity";

/**
 * Use case: Tạo customer mới
 */
@Injectable()
export class CreateCustomerUseCase {
  constructor(
    @Inject(CustomerRepositoryToken)
    private readonly customerRepository: ICustomerRepository,
  ) {}

  async execute(dto: CreateCustomerDto): Promise<CustomerEntity> {
    return this.customerRepository.create(dto);
  }
}
