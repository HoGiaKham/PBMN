import { Injectable, Inject, NotFoundException } from "@nestjs/common";
import { IEmployeeFlowCommissionRepository } from "../../../domain/repositories/employee-flow-commission.repository.interface";
import { EmployeeFlowCommissionRepositoryToken } from "src/shared/tokens/di.tokens";
import { EmployeeFlowCommissionEntity } from "../../../domain/entities/employee-flow-commission.entity";

@Injectable()
export class FindEmployeeFlowCommissionByIdUseCase {
  constructor(
    @Inject(EmployeeFlowCommissionRepositoryToken)
    private readonly repository: IEmployeeFlowCommissionRepository,
  ) {}

  async execute(id: string): Promise<EmployeeFlowCommissionEntity> {
    const commission = await this.repository.findById(id);
    if (!commission) {
      throw new NotFoundException(
        `EmployeeFlowCommission with id ${id} not found`,
      );
    }
    return commission;
  }
}
