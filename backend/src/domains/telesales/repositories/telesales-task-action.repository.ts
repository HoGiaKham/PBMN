import { ConflictException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TelesalesTaskActionEntity } from "../entities/telesales-task-action.entity";
import { ITelesalesTaskActionRepository } from "./telesales-task-action.repository.interface";

@Injectable()
export class TelesalesTaskActionRepository
  implements ITelesalesTaskActionRepository
{
  constructor(
    @InjectRepository(TelesalesTaskActionEntity)
    private readonly repository: Repository<TelesalesTaskActionEntity>,
  ) {}

  async findAll(params?: {
    isActive?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{
    data: TelesalesTaskActionEntity[];
    total: number;
    page: number;
    limit: number;
  }> {
    const { isActive, page = 1, limit = 100 } = params || {};
    const qb = this.repository.createQueryBuilder("action");

    if (isActive !== undefined) {
      qb.andWhere("action.isActive = :isActive", { isActive });
    }

    const skip = (page - 1) * limit;
    qb.skip(skip).take(limit).orderBy("action.createdAt", "DESC");

    const [data, total] = await qb.getManyAndCount();

    return { data, total, page, limit };
  }

  async findById(id: string): Promise<TelesalesTaskActionEntity | null> {
    return this.repository.findOne({ where: { id } });
  }

  async findByCode(code: string): Promise<TelesalesTaskActionEntity | null> {
    return this.repository.findOne({ where: { code } });
  }

  async create(
    data: Partial<TelesalesTaskActionEntity>,
  ): Promise<TelesalesTaskActionEntity> {
    if (data.code) {
      const existing = await this.findByCode(data.code);
      if (existing) {
        throw new ConflictException(
          `Action with code ${data.code} already exists`,
        );
      }
    }

    const action = this.repository.create(data);
    return this.repository.save(action);
  }

  async update(
    id: string,
    data: Partial<TelesalesTaskActionEntity>,
  ): Promise<TelesalesTaskActionEntity> {
    if (data.code) {
      const existing = await this.findByCode(data.code);
      if (existing && existing.id !== id) {
        throw new ConflictException(
          `Action with code ${data.code} already exists`,
        );
      }
    }

    await this.repository.update(id, data);
    const action = await this.repository.findOne({ where: { id } });
    if (!action) {
      throw new Error(`TelesalesTaskAction with id ${id} not found`);
    }
    return action;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}

