import { Injectable, ConflictException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TelesalesTaskStatusEntity } from "../entities/telesales-task-status.entity";
import { ITelesalesTaskStatusRepository } from "./telesales-task-status.repository.interface";

@Injectable()
export class TelesalesTaskStatusRepository
  implements ITelesalesTaskStatusRepository
{
  constructor(
    @InjectRepository(TelesalesTaskStatusEntity)
    private readonly repository: Repository<TelesalesTaskStatusEntity>,
  ) {}

  async findAll(params?: {
    isActive?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{
    data: TelesalesTaskStatusEntity[];
    total: number;
    page: number;
    limit: number;
  }> {
    const { isActive, page = 1, limit = 100 } = params || {};

    const queryBuilder = this.repository.createQueryBuilder("status");

    if (isActive !== undefined) {
      queryBuilder.andWhere("status.isActive = :isActive", { isActive });
    }

    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit).orderBy("status.createdAt", "DESC");

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async findById(id: string): Promise<TelesalesTaskStatusEntity | null> {
    return this.repository.findOne({ where: { id } });
  }

  async findByCode(code: string): Promise<TelesalesTaskStatusEntity | null> {
    return this.repository.findOne({ where: { code } });
  }

  async findByLabel(label: string): Promise<TelesalesTaskStatusEntity | null> {
    return this.repository.findOne({ where: { label } });
  }

  async create(
    data: Partial<TelesalesTaskStatusEntity>,
  ): Promise<TelesalesTaskStatusEntity> {
    // Kiểm tra code đã tồn tại chưa
    if (data.code) {
      const existing = await this.findByCode(data.code);
      if (existing) {
        throw new ConflictException(
          `Status with code ${data.code} already exists`,
        );
      }
    }

    const status = this.repository.create(data);
    return this.repository.save(status);
  }

  async update(
    id: string,
    data: Partial<TelesalesTaskStatusEntity>,
  ): Promise<TelesalesTaskStatusEntity> {
    // Nếu update code, kiểm tra code mới có trùng với status khác không
    if (data.code) {
      const existing = await this.findByCode(data.code);
      if (existing && existing.id !== id) {
        throw new ConflictException(
          `Status with code ${data.code} already exists`,
        );
      }
    }

    await this.repository.update(id, data);
    const status = await this.repository.findOne({ where: { id } });
    if (!status) {
      throw new Error(`TelesalesTaskStatus with id ${id} not found`);
    }
    return status;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
