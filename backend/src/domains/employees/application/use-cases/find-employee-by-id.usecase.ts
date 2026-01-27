import { Injectable, Inject } from "@nestjs/common";
import { IEmployeeRepository } from "../../domain/repositories/employee.repository.interface";
import { EmployeeRepositoryToken } from "src/shared/tokens/di.tokens";
import { EmployeeEntity } from "../../domain/entities/employee.entity";

@Injectable()
export class FindEmployeeByIdUseCase {
  constructor(
    @Inject(EmployeeRepositoryToken)
    private readonly employeeRepository: IEmployeeRepository,
  ) {}

  async execute(id: string): Promise<EmployeeEntity> {
    const employee = await this.employeeRepository.findById(id);
    if (!employee) {
      throw new Error(`Employee with id ${id} not found`);
    }
    return employee;
  }
}
