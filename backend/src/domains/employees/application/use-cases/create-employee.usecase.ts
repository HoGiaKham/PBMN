import { Injectable, Inject } from "@nestjs/common";
import { IEmployeeRepository } from "../../domain/repositories/employee.repository.interface";
import { EmployeeRepositoryToken } from "src/shared/tokens/di.tokens";
import { CreateEmployeeDto } from "../dto/create-employee.dto";
import { EmployeeEntity } from "../../domain/entities/employee.entity";

@Injectable()
export class CreateEmployeeUseCase {
  constructor(
    @Inject(EmployeeRepositoryToken)
    private readonly employeeRepository: IEmployeeRepository,
  ) {}

  async execute(
    dto: CreateEmployeeDto,
    userId: string,
  ): Promise<EmployeeEntity> {
    const employee = await this.employeeRepository.create({
      ...dto,
      createdBy: userId,
      isActive: dto.isActive ?? true,
    });

    return employee;
  }
}
