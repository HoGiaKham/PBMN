import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { LadiPageEntity } from "../entities/ladi-page.entity";
import { ILadiPageRepository } from "./ladi-page.repository.interface";

@Injectable()
export class LadiPageRepository implements ILadiPageRepository {
  constructor(
    @InjectRepository(LadiPageEntity)
    private readonly repository: Repository<LadiPageEntity>,
  ) {}

  async findAll(params: {
    search?: string;
    isActive?: boolean;
    flowId?: string;
    approved?: boolean;
    needApprove?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{
    data: LadiPageEntity[];
    total: number;
    page: number;
    limit: number;
  }> {
    const { search, isActive, flowId, approved, needApprove, page = 1, limit = 20 } = params;

    const queryBuilder = this.repository.createQueryBuilder("ladi_page");

    if (isActive !== undefined) {
      queryBuilder.andWhere("ladi_page.isActive = :isActive", { isActive });
    }

    if (flowId) {
      queryBuilder.andWhere("ladi_page.flowId = :flowId", { flowId });
    }

    if (approved !== undefined) {
      queryBuilder.andWhere("ladi_page.approved = :approved", { approved });
    }

    if (needApprove !== undefined) {
      queryBuilder.andWhere("ladi_page.needApprove = :needApprove", { needApprove });
    }

    if (search) {
      queryBuilder.andWhere(
        `(
          ladi_page.link ILIKE :search OR 
          ladi_page.name ILIKE :search OR
          ladi_page.description ILIKE :search
        )`,
        { search: `%${search}%` },
      );
    }

    const skip = (page - 1) * limit;
    queryBuilder
      .skip(skip)
      .take(limit)
      .orderBy("ladi_page.createdAt", "DESC");

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async findById(id: string): Promise<LadiPageEntity | null> {
    return this.repository.findOne({ where: { id } });
  }

  async create(data: Partial<LadiPageEntity>): Promise<LadiPageEntity> {
    const ladiPage = this.repository.create(data);
    return this.repository.save(ladiPage);
  }

  async update(
    id: string,
    data: Partial<LadiPageEntity>,
  ): Promise<LadiPageEntity> {
    await this.repository.update(id, data);
    const ladiPage = await this.repository.findOne({ where: { id } });
    if (!ladiPage) {
      throw new Error(`LadiPage with id ${id} not found`);
    }
    return ladiPage;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async approve(id: string): Promise<LadiPageEntity> {
    await this.repository.update(id, {
      isActive: true,
      approved: true,
      needApprove: false,
      approveDate: new Date(),
    });
    const ladiPage = await this.repository.findOne({ where: { id } });
    if (!ladiPage) {
      throw new Error(`LadiPage with id ${id} not found`);
    }
    return ladiPage;
  }
}

