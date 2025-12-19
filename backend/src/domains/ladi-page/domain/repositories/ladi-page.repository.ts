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
    userId?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: LadiPageEntity[];
    total: number;
    page: number;
    limit: number;
  }> {
    const {
      search,
      isActive,
      flowId,
      approved,
      needApprove,
      userId,
      page = 1,
      limit = 20,
    } = params;

    // Helper function to apply filters
    const applyFilters = (
      qb: ReturnType<typeof this.repository.createQueryBuilder>,
    ) => {
      if (isActive !== undefined) {
        qb.andWhere("ladi_page.isActive = :isActive", { isActive });
      }
      if (flowId) {
        qb.andWhere("ladi_page.flowId = :flowId", { flowId });
      }
      if (approved !== undefined) {
        qb.andWhere("ladi_page.approved = :approved", { approved });
      }
      if (needApprove !== undefined) {
        qb.andWhere("ladi_page.needApprove = :needApprove", { needApprove });
      }
      if (userId) {
        qb.andWhere("ladi_page.userId = :userId", { userId });
      }
      if (search) {
        qb.andWhere(
          `(
            ladi_page.link ILIKE :search OR 
            ladi_page.name ILIKE :search OR
            ladi_page.description ILIKE :search
          )`,
          { search: `%${search}%` },
        );
      }
    };

    // Count query (without join for performance)
    const countQueryBuilder = this.repository.createQueryBuilder("ladi_page");
    applyFilters(countQueryBuilder);
    const total = await countQueryBuilder.getCount();

    // Data query (with join for user info)
    const dataQueryBuilder = this.repository
      .createQueryBuilder("ladi_page")
      .leftJoin("ladi_page.user", "user")
      .addSelect(["user.id", "user.fullName"]);
    applyFilters(dataQueryBuilder);

    const skip = (page - 1) * limit;
    dataQueryBuilder
      .skip(skip)
      .take(limit)
      .orderBy("ladi_page.createdAt", "DESC");

    const data = await dataQueryBuilder.getMany();

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async findById(id: string): Promise<LadiPageEntity | null> {
    return this.repository
      .createQueryBuilder("ladi_page")
      .leftJoin("ladi_page.user", "user")
      .addSelect(["user.id", "user.fullName"])
      .where("ladi_page.id = :id", { id })
      .getOne();
  }

  async findActiveByLink(link: string): Promise<LadiPageEntity | null> {
    return this.repository
      .createQueryBuilder("ladi_page")
      .where("ladi_page.link = :link", { link })
      .andWhere("ladi_page.isActive = :isActive", { isActive: true })
      .andWhere("ladi_page.approved = :approved", { approved: true })
      .getOne();
  }

  async findActiveByLinkAndFlowId(
    link: string,
    flowId: string,
    excludeId?: string,
  ): Promise<LadiPageEntity | null> {
    const queryBuilder = this.repository
      .createQueryBuilder("ladi_page")
      .where("ladi_page.link = :link", { link })
      .andWhere("ladi_page.flowId = :flowId", { flowId })
      .andWhere("ladi_page.isActive = :isActive", { isActive: true });

    if (excludeId) {
      queryBuilder.andWhere("ladi_page.id != :excludeId", { excludeId });
    }

    return queryBuilder.getOne();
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
    const ladiPage = await this.repository
      .createQueryBuilder("ladi_page")
      .leftJoin("ladi_page.user", "user")
      .addSelect(["user.id", "user.fullName"])
      .where("ladi_page.id = :id", { id })
      .getOne();
    if (!ladiPage) {
      throw new Error(`LadiPage with id ${id} not found`);
    }
    return ladiPage;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async approve(
    id: string,
    flowId: string,
    approvedBy: string,
  ): Promise<LadiPageEntity> {
    await this.repository.update(id, {
      flowId,
      isActive: true,
      approved: true,
      needApprove: false,
      approveDate: new Date(),
      approvedBy,
    });
    const ladiPage = await this.repository
      .createQueryBuilder("ladi_page")
      .leftJoin("ladi_page.user", "user")
      .addSelect(["user.id", "user.fullName"])
      .where("ladi_page.id = :id", { id })
      .getOne();
    if (!ladiPage) {
      throw new Error(`LadiPage with id ${id} not found`);
    }
    return ladiPage;
  }
}
