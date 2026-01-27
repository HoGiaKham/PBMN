import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { EmployeeRepositoryToken } from "src/shared/tokens/di.tokens";
import { User } from "../users/domain/entities/user.entity";
import { FindEmployeesUseCase } from "./application/use-cases/find-employees.usecase";
import { FindEmployeeByIdUseCase } from "./application/use-cases/find-employee-by-id.usecase";
import { CreateEmployeeUseCase } from "./application/use-cases/create-employee.usecase";
import { UpdateEmployeeUseCase } from "./application/use-cases/update-employee.usecase";
import { DeleteEmployeeUseCase } from "./application/use-cases/delete-employee.usecase";
import { EmployeeEntity } from "./domain/entities/employee.entity";
import { EmployeeRepository } from "./domain/repositories/employee.repository";
import { EmployeesController } from "./interface/controllers/employees.controller";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      EmployeeEntity,
      User,
    ]),
  ],
  controllers: [EmployeesController],
  providers: [
    {
      provide: EmployeeRepositoryToken,
      useClass: EmployeeRepository,
    },
    FindEmployeesUseCase,
    FindEmployeeByIdUseCase,
    CreateEmployeeUseCase,
    UpdateEmployeeUseCase,
    DeleteEmployeeUseCase,
  ],
  exports: [
    EmployeeRepositoryToken,
    FindEmployeesUseCase,
    FindEmployeeByIdUseCase,
    CreateEmployeeUseCase,
    UpdateEmployeeUseCase,
    DeleteEmployeeUseCase,
  ],
})
export class EmployeesModule {}
