import { Inject, Injectable } from "@nestjs/common";
import { ICustomerRepository } from "../../domain/repositories/customer.repository.interface";
import { CustomerRepositoryToken } from "src/shared/tokens/di.tokens";
import { GetCustomerDto } from "../dto/get-customer.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { CustomerEntity } from "../../domain/entities/customer.entity";

/**
 * Use case: Lấy danh sách customers với phân trang và filter
 */
@Injectable()
export class FindCustomersUseCase {
  constructor(
    @Inject(CustomerRepositoryToken)
    private readonly customerRepository: ICustomerRepository,
  ) {}

  async execute(dto: GetCustomerDto): Promise<PaginatedResult<CustomerEntity>> {
    const result = await this.customerRepository.findAll({
      source: dto.source,
      type: dto.type,
      status: dto.status,
      search: dto.search,
      hasMultiplePhones: dto.hasMultiplePhones,
      page: dto.page,
      limit: dto.limit,
    });

    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }
}
