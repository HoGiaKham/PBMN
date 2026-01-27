import { Injectable, Inject } from "@nestjs/common";
import { IEmployeeRepository } from "../../domain/repositories/employee.repository.interface";
import { EmployeeRepositoryToken } from "src/shared/tokens/di.tokens";

@Injectable()
export class DeleteEmployeeUseCase {
  constructor(
    @Inject(EmployeeRepositoryToken)
    private readonly employeeRepository: IEmployeeRepository,
  ) {}

  async execute(id: string): Promise<void> {
    await this.employeeRepository.delete(id);
  }
}
