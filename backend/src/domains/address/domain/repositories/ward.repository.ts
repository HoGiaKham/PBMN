import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { WardEntity } from "../entities/ward.entity";
import {
  IWardRepository,
  FindAllWardsOptions,
} from "./ward.repository.interface";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

@Injectable()
export class WardRepository implements IWardRepository {
  constructor(
    @InjectRepository(WardEntity)
    private readonly repository: Repository<WardEntity>,
  ) {}

  async findById(id: string): Promise<WardEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ["district", "district.province"],
    });
  }

  async findByCode(code: string): Promise<WardEntity | null> {
    return this.repository.findOne({
      where: { code },
      relations: ["district", "district.province"],
    });
  }

  async findByDistrictId(districtId: string): Promise<WardEntity[]> {
    return this.repository.find({
      where: { districtId },
      order: { name: "ASC" },
    });
  }

  async findAll(): Promise<WardEntity[]> {
    return this.repository.find({
      order: { name: "ASC" },
      relations: ["district", "district.province"],
    });
  }

  async findAllPaginated(
    options: FindAllWardsOptions,
  ): Promise<PaginatedResult<WardEntity>> {
    const { districtId, search, page = 1, limit = 20 } = options;
    const skip = (page - 1) * limit;

    const queryBuilder = this.repository
      .createQueryBuilder("ward")
      .leftJoinAndSelect("ward.district", "district")
      .leftJoinAndSelect("district.province", "province");

    if (districtId) {
      queryBuilder.andWhere("ward.district_id = :districtId", { districtId });
    }

    if (search) {
      queryBuilder.andWhere(
        "(ward.name ILIKE :search OR ward.code ILIKE :search)",
        { search: `%${search}%` },
      );
    }

    const total = await queryBuilder.getCount();

    const data = await queryBuilder
      .orderBy("ward.name", "ASC")
      .skip(skip)
      .take(limit)
      .getMany();

    return new PaginatedResult(data, total, page, limit);
  }

  async create(entity: Partial<WardEntity>): Promise<WardEntity> {
    const newEntity = this.repository.create(entity);
    return this.repository.save(newEntity);
  }

  async update(id: string, entity: Partial<WardEntity>): Promise<void> {
    await this.repository.update(id, entity);
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
