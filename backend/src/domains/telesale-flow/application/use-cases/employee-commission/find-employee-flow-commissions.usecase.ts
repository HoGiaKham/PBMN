import { Injectable, Inject } from "@nestjs/common";
import { IEmployeeFlowCommissionRepository } from "../../../domain/repositories/employee-flow-commission.repository.interface";
import { EmployeeFlowCommissionRepositoryToken } from "src/shared/tokens/di.tokens";
import { GetEmployeeFlowCommissionDto } from "../../dto/get-employee-flow-commission.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { EmployeeFlowCommissionEntity } from "../../../domain/entities/employee-flow-commission.entity";

@Injectable()
export class FindEmployeeFlowCommissionsUseCase {
  constructor(
    @Inject(EmployeeFlowCommissionRepositoryToken)
    private readonly repository: IEmployeeFlowCommissionRepository,
  ) {}

  async execute(
    dto: GetEmployeeFlowCommissionDto,
  ): Promise<PaginatedResult<EmployeeFlowCommissionEntity>> {
    const result = await this.repository.findAll({
      employeeId: dto.employeeId,
      flowId: dto.flowId,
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
