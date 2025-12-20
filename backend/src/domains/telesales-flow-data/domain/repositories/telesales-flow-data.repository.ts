import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TelesalesFlowDataEntity } from "../entities/telesales-flow-data.entity";
import { ITelesalesFlowDataRepository } from "./telesales-flow-data.repository.interface";
import { ApproveStatus } from "src/shared/enums/telesales.enums";
import { TelesalesFlowDataType } from "../entities/telesales-flow-data.entity";

@Injectable()
export class TelesalesFlowDataRepository implements ITelesalesFlowDataRepository {
  constructor(
    @InjectRepository(TelesalesFlowDataEntity)
    private readonly repository: Repository<TelesalesFlowDataEntity>,
  ) {}

  async findAll(params: {
    search?: string;
    isActive?: boolean;
    flowId?: string;
    flowIds?: string[];
    approveStatus?: ApproveStatus;
    userId?: string;
    type?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: TelesalesFlowDataEntity[];
    total: number;
    page: number;
    limit: number;
  }> {
    const {
      search,
      isActive,
      flowId,
      flowIds,
      approveStatus,
      userId,
      type,
      page = 1,
      limit = 20,
    } = params;

    // Helper function to apply filters
    const applyFilters = (
      qb: ReturnType<typeof this.repository.createQueryBuilder>,
    ) => {
      if (isActive !== undefined) {
        qb.andWhere("telesales_flow_data.isActive = :isActive", { isActive });
      }
      if (flowIds && flowIds.length > 0) {
        qb.andWhere("telesales_flow_data.flowId IN (:...flowIds)", { flowIds });
      } else if (flowId) {
        qb.andWhere("telesales_flow_data.flowId = :flowId", { flowId });
      }
      if (approveStatus !== undefined) {
        qb.andWhere("telesales_flow_data.approveStatus = :approveStatus", { approveStatus });
      }
      if (userId) {
        qb.andWhere("telesales_flow_data.userId = :userId", { userId });
      }
      if (type) {
        qb.andWhere("telesales_flow_data.type = :type", { type });
      }
      if (search) {
        qb.andWhere(
          `(
            telesales_flow_data.name ILIKE :search OR
            CAST(telesales_flow_data.metadata AS TEXT) ILIKE :search
          )`,
          { search: `%${search}%` },
        );
      }
    };

    // Count query (without join for performance)
    const countQueryBuilder = this.repository.createQueryBuilder("telesales_flow_data");
    applyFilters(countQueryBuilder);
    const total = await countQueryBuilder.getCount();

    // Data query (with join for user info)
    const dataQueryBuilder = this.repository
      .createQueryBuilder("telesales_flow_data")
      .leftJoin("telesales_flow_data.user", "user")
      .addSelect(["user.id", "user.fullName"]);
    applyFilters(dataQueryBuilder);

    const skip = (page - 1) * limit;
    dataQueryBuilder
      .skip(skip)
      .take(limit)
      .orderBy("telesales_flow_data.createdAt", "DESC");

    const data = await dataQueryBuilder.getMany();

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async findById(id: string): Promise<TelesalesFlowDataEntity | null> {
    return this.repository
      .createQueryBuilder("telesales_flow_data")
      .leftJoin("telesales_flow_data.user", "user")
      .addSelect(["user.id", "user.fullName"])
      .where("telesales_flow_data.id = :id", { id })
      .getOne();
  }

  async findByFlowIds(flowIds: string[]): Promise<TelesalesFlowDataEntity[]> {
    if (flowIds.length === 0) {
      return [];
    }
    return this.repository
      .createQueryBuilder("telesales_flow_data")
      .leftJoin("telesales_flow_data.user", "user")
      .addSelect(["user.id", "user.fullName"])
      .where("telesales_flow_data.flowId IN (:...flowIds)", { flowIds })
      .orderBy("telesales_flow_data.createdAt", "DESC")
      .getMany();
  }

  async findActiveByLink(link: string): Promise<TelesalesFlowDataEntity | null> {
    return this.repository
      .createQueryBuilder("telesales_flow_data")
      .where("telesales_flow_data.type = :type", { type: TelesalesFlowDataType.LADI_PAGE })
      .andWhere("telesales_flow_data.isActive = :isActive", { isActive: true })
      .andWhere("telesales_flow_data.approveStatus = :approveStatus", { approveStatus: ApproveStatus.APPROVED })
      .andWhere("telesales_flow_data.metadata->>'link' = :link", { link })
      .getOne();
  }

  async findActiveByLinkAndFlowId(
    link: string,
    flowId: string,
    excludeId?: string,
  ): Promise<TelesalesFlowDataEntity | null> {
    const qb = this.repository
      .createQueryBuilder("telesales_flow_data")
      .where("telesales_flow_data.flowId = :flowId", { flowId })
      .andWhere("telesales_flow_data.type = :type", { type: TelesalesFlowDataType.LADI_PAGE })
      .andWhere("telesales_flow_data.isActive = :isActive", { isActive: true })
      .andWhere("telesales_flow_data.approveStatus = :approveStatus", { approveStatus: ApproveStatus.APPROVED })
      .andWhere("telesales_flow_data.metadata->>'link' = :link", { link });
    
    if (excludeId) {
      qb.andWhere("telesales_flow_data.id != :excludeId", { excludeId });
    }
    
    return qb.getOne();
  }

  async create(data: Partial<TelesalesFlowDataEntity>): Promise<TelesalesFlowDataEntity> {
    const telesalesFlowData = this.repository.create(data);
    return this.repository.save(telesalesFlowData);
  }

  async update(
    id: string,
    data: Partial<TelesalesFlowDataEntity>,
  ): Promise<TelesalesFlowDataEntity> {
    await this.repository.update(id, data);
    const telesalesFlowData = await this.repository
      .createQueryBuilder("telesales_flow_data")
      .leftJoin("telesales_flow_data.user", "user")
      .addSelect(["user.id", "user.fullName"])
      .where("telesales_flow_data.id = :id", { id })
      .getOne();
    if (!telesalesFlowData) {
      throw new Error(`TelesalesFlowData with id ${id} not found`);
    }
    return telesalesFlowData;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async approve(
    id: string,
    flowId: string | undefined,
    approvedBy: string,
  ): Promise<TelesalesFlowDataEntity> {
    await this.repository.update(id, {
      flowId,
      isActive: true,
      approveStatus: ApproveStatus.APPROVED,
      approveDate: new Date(),
      approvedBy,
    });
    const telesalesFlowData = await this.repository
      .createQueryBuilder("telesales_flow_data")
      .leftJoin("telesales_flow_data.user", "user")
      .addSelect(["user.id", "user.fullName"])
      .where("telesales_flow_data.id = :id", { id })
      .getOne();
    if (!telesalesFlowData) {
      throw new Error(`TelesalesFlowData with id ${id} not found`);
    }
    return telesalesFlowData;
  }

  async reject(
    id: string,
  ): Promise<TelesalesFlowDataEntity> {
    await this.repository.update(id, {
      approveStatus: ApproveStatus.PENDING,
      approveDate: null,
      approvedBy: null,
    });
    const telesalesFlowData = await this.repository
      .createQueryBuilder("telesales_flow_data")
      .leftJoin("telesales_flow_data.user", "user")
      .addSelect(["user.id", "user.fullName"])
      .where("telesales_flow_data.id = :id", { id })
      .getOne();
    if (!telesalesFlowData) {
      throw new Error(`TelesalesFlowData with id ${id} not found`);
    }
    return telesalesFlowData;
  }
}


