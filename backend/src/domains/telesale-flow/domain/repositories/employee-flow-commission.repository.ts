import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { EmployeeFlowCommissionEntity } from "../entities/employee-flow-commission.entity";
import { IEmployeeFlowCommissionRepository } from "./employee-flow-commission.repository.interface";

@Injectable()
export class EmployeeFlowCommissionRepository
  implements IEmployeeFlowCommissionRepository
{
  constructor(
    @InjectRepository(EmployeeFlowCommissionEntity)
    private readonly repository: Repository<EmployeeFlowCommissionEntity>,
  ) {}

  async findAll(params: {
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
  }> {
    const { employeeId, flowId, isActive, page = 1, limit = 20 } = params;
    const skip = (page - 1) * limit;

    const queryBuilder = this.repository.createQueryBuilder("commission");

    if (employeeId) {
      queryBuilder.andWhere("commission.employeeId = :employeeId", { employeeId });
    }

    if (flowId) {
      queryBuilder.andWhere("commission.flowId = :flowId", { flowId });
    }

    if (isActive !== undefined) {
      queryBuilder.andWhere("commission.isActive = :isActive", { isActive });
    }

    queryBuilder
      .leftJoinAndSelect("commission.employee", "employee")
      .leftJoinAndSelect("commission.flow", "flow")
      .skip(skip)
      .take(limit)
      .orderBy("commission.createdAt", "DESC");

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async findById(id: string): Promise<EmployeeFlowCommissionEntity | null> {
    return this.repository
      .createQueryBuilder("commission")
      .leftJoinAndSelect("commission.employee", "employee")
      .leftJoinAndSelect("commission.flow", "flow")
      .where("commission.id = :id", { id })
      .getOne();
  }

  async findByEmployeeAndFlow(
    employeeId: string,
    flowId: string,
  ): Promise<EmployeeFlowCommissionEntity | null> {
    return this.repository
      .createQueryBuilder("commission")
      .leftJoinAndSelect("commission.employee", "employee")
      .leftJoinAndSelect("commission.flow", "flow")
      .where("commission.employeeId = :employeeId", { employeeId })
      .andWhere("commission.flowId = :flowId", { flowId })
      .getOne();
  }

  async create(
    data: Partial<EmployeeFlowCommissionEntity>,
  ): Promise<EmployeeFlowCommissionEntity> {
    const commission = this.repository.create(data);
    return this.repository.save(commission);
  }

  async update(
    id: string,
    data: Partial<EmployeeFlowCommissionEntity>,
  ): Promise<EmployeeFlowCommissionEntity> {
    await this.repository.update(id, data);
    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(
        `EmployeeFlowCommission with id ${id} not found after update`,
      );
    }
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
