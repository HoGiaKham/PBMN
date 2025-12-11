import { Inject, Injectable } from "@nestjs/common";
import {
  ICustomerRepository,
  CUSTOMER_REPOSITORY_TOKEN,
} from "../../domain/repositories/customer.repository.interface";
import { CreateCustomerDto } from "../dto/create-customer.dto";
import { CustomerEntity } from "../../domain/entities/customer.entity";

/**
 * Use case: Tạo customer mới
 */
@Injectable()
export class CreateCustomerUseCase {
  constructor(
    @Inject(CUSTOMER_REPOSITORY_TOKEN)
    private readonly customerRepository: ICustomerRepository,
  ) {}

  async execute(dto: CreateCustomerDto): Promise<CustomerEntity> {
    return this.customerRepository.create(dto);
  }
}

