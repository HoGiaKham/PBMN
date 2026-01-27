import { EmployeeFlowCommissionEntity } from "../entities/employee-flow-commission.entity";

export interface IEmployeeFlowCommissionRepository {
  findAll(params: {
    employeeId?: string;
    flowId?: string;
    isActive?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{
    data: EmployeeFlowCommissionEntity[];
    total: number;
    page: number;
    limit: number;
  }>;

  findById(id: string): Promise<EmployeeFlowCommissionEntity | null>;

  findByEmployeeAndFlow(
    employeeId: string,
    flowId: string,
  ): Promise<EmployeeFlowCommissionEntity | null>;

  create(
    data: Partial<EmployeeFlowCommissionEntity>,
  ): Promise<EmployeeFlowCommissionEntity>;

  update(
    id: string,
    data: Partial<EmployeeFlowCommissionEntity>,
  ): Promise<EmployeeFlowCommissionEntity>;

  delete(id: string): Promise<void>;
}
