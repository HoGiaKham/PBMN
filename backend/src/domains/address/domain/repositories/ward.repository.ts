import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { WardEntity } from "../entities/ward.entity";
import { IWardRepository } from "./ward.repository.interface";

@Injectable()
export class WardRepository implements IWardRepository {
  constructor(
    @InjectRepository(WardEntity)
    private readonly repository: Repository<WardEntity>,
  ) {}

  async findById(id: string): Promise<WardEntity | null> {
    return this.repository.findOne({ where: { id }, relations: ["district", "district.province"] });
  }

  async findByCode(code: string): Promise<WardEntity | null> {
    return this.repository.findOne({ where: { code }, relations: ["district", "district.province"] });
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

