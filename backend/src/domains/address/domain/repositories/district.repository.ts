import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { DistrictEntity } from "../entities/district.entity";
import { IDistrictRepository } from "./district.repository.interface";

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
    return this.repository.findOne({ where: { code }, relations: ["province"] });
  }

  async findByProvinceId(provinceId: string): Promise<DistrictEntity[]> {
    return this.repository.find({
      where: { provinceId },
      order: { name: "ASC" },
    });
  }

  async findAll(): Promise<DistrictEntity[]> {
    return this.repository.find({ order: { name: "ASC" }, relations: ["province"] });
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

