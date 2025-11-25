import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { TelesalesTaskActivityEntity } from "../entities/telesales-task-activity.entity";
import { ITelesalesTaskActivityRepository } from "./telesales-task-activity.repository.interface";

@Injectable()
export class TelesalesTaskActivityRepository
  implements ITelesalesTaskActivityRepository
{
  constructor(
    @InjectRepository(TelesalesTaskActivityEntity)
    private readonly repository: Repository<TelesalesTaskActivityEntity>,
  ) {}

  async findByFromStatusId(
    fromStatusId: string | null,
  ): Promise<TelesalesTaskActivityEntity[]> {
    const qb = this.repository
      .createQueryBuilder("activity")
      .leftJoinAndSelect("activity.fromStatus", "fromStatus")
      .leftJoinAndSelect("activity.toStatus", "toStatus")
      .leftJoinAndSelect("activity.action", "action")
      .where("activity.isActive = :isActive", { isActive: true })
      .orderBy("activity.createdAt", "ASC");

    if (fromStatusId) {
      qb.andWhere("activity.fromStatusId = :fromStatusId", { fromStatusId });
    } else {
      qb.andWhere("activity.fromStatusId IS NULL");
    }

    return qb.getMany();
  }

  async findById(id: string): Promise<TelesalesTaskActivityEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ["fromStatus", "toStatus", "action"],
    });
  }

  async create(
    data: Partial<TelesalesTaskActivityEntity>,
  ): Promise<TelesalesTaskActivityEntity> {
    const activity = this.repository.create(data);
    return this.repository.save(activity);
  }

  async update(
    id: string,
    data: Partial<TelesalesTaskActivityEntity>,
  ): Promise<TelesalesTaskActivityEntity> {
    await this.repository.update(id, data);
    const activity = await this.repository.findOne({
      where: { id },
      relations: ["fromStatus", "toStatus", "action"],
    });
    if (!activity) {
      throw new Error(`TelesalesTaskActivity with id ${id} not found`);
    }
    return activity;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async findAll(params: {
    page?: number;
    limit?: number;
    isActive?: boolean;
  }): Promise<PaginatedResult<TelesalesTaskActivityEntity>> {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.max(1, params.limit ?? 20);

    const qb = this.repository
      .createQueryBuilder("activity")
      .leftJoinAndSelect("activity.fromStatus", "fromStatus")
      .leftJoinAndSelect("activity.toStatus", "toStatus")
      .leftJoinAndSelect("activity.action", "action")
      .orderBy("activity.fromStatusId", "ASC")
      .addOrderBy("activity.actionId", "ASC")
      .addOrderBy("activity.toStatusId", "ASC");

    if (params.isActive !== undefined) {
      qb.andWhere("activity.isActive = :isActive", { isActive: params.isActive });
    }

    const [data, total] = await qb.skip((page - 1) * limit).take(limit).getManyAndCount();

    return new PaginatedResult(data, total, page, limit);
  }
}
