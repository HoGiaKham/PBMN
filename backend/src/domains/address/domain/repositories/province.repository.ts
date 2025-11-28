import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ProvinceEntity } from "../entities/province.entity";
import { IProvinceRepository } from "./province.repository.interface";

@Injectable()
export class ProvinceRepository implements IProvinceRepository {
  constructor(
    @InjectRepository(ProvinceEntity)
    private readonly repository: Repository<ProvinceEntity>,
  ) {}

  async findById(id: string): Promise<ProvinceEntity | null> {
    return this.repository.findOne({ where: { id } });
  }

  async findByCode(code: string): Promise<ProvinceEntity | null> {
    return this.repository.findOne({ where: { code } });
  }

  async findAll(): Promise<ProvinceEntity[]> {
    return this.repository.find({ order: { name: "ASC" } });
  }

  async create(entity: Partial<ProvinceEntity>): Promise<ProvinceEntity> {
    const newEntity = this.repository.create(entity);
    return this.repository.save(newEntity);
  }

  async update(id: string, entity: Partial<ProvinceEntity>): Promise<void> {
    await this.repository.update(id, entity);
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}

