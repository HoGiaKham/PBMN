import { Injectable, Inject } from "@nestjs/common";
import { IEmployeeFlowCommissionRepository } from "../../../domain/repositories/employee-flow-commission.repository.interface";
import { EmployeeFlowCommissionRepositoryToken } from "src/shared/tokens/di.tokens";

@Injectable()
export class DeleteEmployeeFlowCommissionUseCase {
  constructor(
    @Inject(EmployeeFlowCommissionRepositoryToken)
    private readonly repository: IEmployeeFlowCommissionRepository,
  ) {}

  async execute(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
