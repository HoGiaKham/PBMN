import { Injectable, Inject, ConflictException } from "@nestjs/common";
import { IEmployeeFlowCommissionRepository } from "../../../domain/repositories/employee-flow-commission.repository.interface";
import { EmployeeFlowCommissionRepositoryToken } from "src/shared/tokens/di.tokens";
import { CreateEmployeeFlowCommissionDto } from "../../dto/create-employee-flow-commission.dto";
import { EmployeeFlowCommissionEntity } from "../../../domain/entities/employee-flow-commission.entity";

@Injectable()
export class CreateEmployeeFlowCommissionUseCase {
  constructor(
    @Inject(EmployeeFlowCommissionRepositoryToken)
    private readonly repository: IEmployeeFlowCommissionRepository,
  ) {}

  async execute(
    dto: CreateEmployeeFlowCommissionDto,
    userId: string,
  ): Promise<EmployeeFlowCommissionEntity> {
    // Kiểm tra xem đã tồn tại config cho employee-flow này chưa
    const existing = await this.repository.findByEmployeeAndFlow(
      dto.employeeId,
      dto.flowId,
    );

    if (existing) {
      throw new ConflictException(
        `EmployeeFlowCommission already exists for employee ${dto.employeeId} and flow ${dto.flowId}`,
      );
    }

    const commission = await this.repository.create({
      ...dto,
      createdBy: userId,
      isActive: dto.isActive ?? true,
    });

    return commission;
  }
}
