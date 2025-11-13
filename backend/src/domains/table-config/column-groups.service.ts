// src/features/columns/services/column-groups.service.ts
import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, ILike } from "typeorm";
import { ColumnGroup } from "./entities/column-group.entity";
import { FilterGroupDto } from "./dto/filter-group.dto";

@Injectable()
export class ColumnGroupsService {
  constructor(
    @InjectRepository(ColumnGroup)
    private readonly groupRepo: Repository<ColumnGroup>,
  ) {}

  async findAll(query: FilterGroupDto) {
    const { page = 1, limit = 50, name, code } = query;
    const where: any = {};
    if (name) where.name = ILike(`%${name}%`);
    if (code) where.code = ILike(`%${code}%`);

    const [data, total] = await this.groupRepo.findAndCount({
      where,
      order: { sortOrder: "ASC", name: "ASC" },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { data, total, page, limit };
  }

  async findOne(id: string) {
    return this.groupRepo.findOne({ where: { id } });
  }
}
