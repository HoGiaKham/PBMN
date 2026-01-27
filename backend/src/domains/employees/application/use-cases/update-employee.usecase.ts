import { Injectable, Inject } from "@nestjs/common";
import { IEmployeeRepository } from "../../domain/repositories/employee.repository.interface";
import { EmployeeRepositoryToken } from "src/shared/tokens/di.tokens";
import { UpdateEmployeeDto } from "../dto/update-employee.dto";
import { EmployeeEntity } from "../../domain/entities/employee.entity";

@Injectable()
export class UpdateEmployeeUseCase {
  constructor(
    @Inject(EmployeeRepositoryToken)
    private readonly employeeRepository: IEmployeeRepository,
  ) {}

  async execute(
    id: string,
    dto: UpdateEmployeeDto,
  ): Promise<EmployeeEntity> {
    return this.employeeRepository.update(id, dto);
  }
}
