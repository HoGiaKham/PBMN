import { Injectable, Inject } from "@nestjs/common";
import { IEmployeeRepository } from "../../domain/repositories/employee.repository.interface";
import { EmployeeRepositoryToken } from "src/shared/tokens/di.tokens";
import { GetEmployeeDto } from "../dto/get-employee.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { EmployeeEntity } from "../../domain/entities/employee.entity";

@Injectable()
export class FindEmployeesUseCase {
  constructor(
    @Inject(EmployeeRepositoryToken)
    private readonly employeeRepository: IEmployeeRepository,
  ) {}

  async execute(
    dto: GetEmployeeDto,
  ): Promise<PaginatedResult<EmployeeEntity>> {
    const result = await this.employeeRepository.findAll({
      search: dto.search,
      isActive: dto.isActive,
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
