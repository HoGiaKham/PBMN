import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { DistrictEntity } from "../entities/district.entity";
import {
  IDistrictRepository,
  FindAllDistrictsOptions,
} from "./district.repository.interface";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

@Injectable()
export class DistrictRepository implements IDistrictRepository {
  constructor(
    @InjectRepository(DistrictEntity)
    private readonly repository: Repository<DistrictEntity>,
  ) {}

  async findById(id: string): Promise<DistrictEntity | null> {
    return this.repository.findOne({ where: { id }, relations: ["province"] });
  }

  async findByCode(code: string): Promise<DistrictEntity | null> {
    return this.repository.findOne({
      where: { code },
      relations: ["province"],
    });
  }

  async findByProvinceId(provinceId: string): Promise<DistrictEntity[]> {
    return this.repository.find({
      where: { provinceId },
      order: { name: "ASC" },
    });
  }

  async findAll(): Promise<DistrictEntity[]> {
    return this.repository.find({
      order: { name: "ASC" },
      relations: ["province"],
    });
  }

  async findAllPaginated(
    options: FindAllDistrictsOptions,
  ): Promise<PaginatedResult<DistrictEntity>> {
    const { provinceId, search, page = 1, limit = 20 } = options;
    const skip = (page - 1) * limit;

    const queryBuilder = this.repository
      .createQueryBuilder("district")
      .leftJoinAndSelect("district.province", "province");

    if (provinceId) {
      queryBuilder.andWhere("district.province_id = :provinceId", {
        provinceId,
      });
    }

    if (search) {
      queryBuilder.andWhere(
        "(district.name ILIKE :search OR district.code ILIKE :search)",
        { search: `%${search}%` },
      );
    }

    const total = await queryBuilder.getCount();

    const data = await queryBuilder
      .orderBy("district.name", "ASC")
      .skip(skip)
      .take(limit)
      .getMany();

    return new PaginatedResult(data, total, page, limit);
  }

  async create(entity: Partial<DistrictEntity>): Promise<DistrictEntity> {
    const newEntity = this.repository.create(entity);
    return this.repository.save(newEntity);
  }

  async update(id: string, entity: Partial<DistrictEntity>): Promise<void> {
    await this.repository.update(id, entity);
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
