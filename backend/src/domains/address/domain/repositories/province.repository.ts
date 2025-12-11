import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ProvinceEntity } from "../entities/province.entity";
import {
  IProvinceRepository,
  FindAllProvincesOptions,
} from "./province.repository.interface";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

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

  async findAllPaginated(
    options: FindAllProvincesOptions,
  ): Promise<PaginatedResult<ProvinceEntity>> {
    const { search, page = 1, limit = 20 } = options;
    const skip = (page - 1) * limit;

    const queryBuilder = this.repository.createQueryBuilder("province");

    if (search) {
      queryBuilder.andWhere(
        "(province.name ILIKE :search OR province.code ILIKE :search)",
        { search: `%${search}%` },
      );
    }

    const total = await queryBuilder.getCount();

    const data = await queryBuilder
      .orderBy("province.name", "ASC")
      .skip(skip)
      .take(limit)
      .getMany();

    return new PaginatedResult(data, total, page, limit);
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
