import { Injectable, Inject } from "@nestjs/common";
import { IEmployeeFlowCommissionRepository } from "../../../domain/repositories/employee-flow-commission.repository.interface";
import { EmployeeFlowCommissionRepositoryToken } from "src/shared/tokens/di.tokens";
import { UpdateEmployeeFlowCommissionDto } from "../../dto/update-employee-flow-commission.dto";
import { EmployeeFlowCommissionEntity } from "../../../domain/entities/employee-flow-commission.entity";

@Injectable()
export class UpdateEmployeeFlowCommissionUseCase {
  constructor(
    @Inject(EmployeeFlowCommissionRepositoryToken)
    private readonly repository: IEmployeeFlowCommissionRepository,
  ) {}

  async execute(
    id: string,
    dto: UpdateEmployeeFlowCommissionDto,
  ): Promise<EmployeeFlowCommissionEntity> {
    return this.repository.update(id, dto);
  }
}
