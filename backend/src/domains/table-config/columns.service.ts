// src/features/columns/services/columns.service.ts
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, ILike } from "typeorm";
import { ColumnDef } from "./entities/column.entity";
import { ColumnGroup } from "./entities/column-group.entity";
import { FilterColumnDto } from "./dto/filter-column.dto";
import { UpsertColumnDto } from "./dto/upsert-column.dto";

@Injectable()
export class ColumnsService {
  constructor(
    @InjectRepository(ColumnDef)
    private readonly colRepo: Repository<ColumnDef>,
    @InjectRepository(ColumnGroup)
    private readonly groupRepo: Repository<ColumnGroup>,
  ) {}

  async findAll(query: FilterColumnDto) {
    const { page = 1, limit = 20, key, label, groupId, format, source } = query;
    const where: any = {};

    if (key) where.key = ILike(`%${key}%`);
    if (label) where.label = ILike(`%${label}%`);
    if (groupId) where.group = { id: groupId };
    if (format) where.format = format;
    if (source) where.source = source;

    const [data, total] = await this.colRepo.findAndCount({
      where,
      relations: { group: true },
      order: { createdAt: "DESC" },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { data, total, page, limit };
  }

  async findOne(id: number) {
    const row = await this.colRepo.findOne({
      where: { id },
      relations: { group: true },
    });
    if (!row) throw new NotFoundException("Column not found");
    return row;
  }

  async create(dto: UpsertColumnDto) {
    const group = await this.groupRepo.findOne({ where: { id: dto.groupId } });
    if (!group) throw new BadRequestException("Invalid groupId");

    const entity = this.colRepo.create({
      key: dto.key.trim(),
      label: dto.label.trim(),
      description: dto.description?.trim(),
      format: dto.format,
      source: dto.source,
      defaultWidth: dto.defaultWidth,
      group,
    });

    try {
      return await this.colRepo.save(entity);
    } catch (e: any) {
      if (e?.code === "23505") {
        // unique violation (Postgres)
        throw new ConflictException(`Column key "${dto.key}" already exists`);
      }
      throw e;
    }
  }

  async update(id: number, dto: UpsertColumnDto) {
    const col = await this.colRepo.findOne({
      where: { id },
      relations: { group: true },
    });
    if (!col) throw new NotFoundException("Column not found");

    if (dto.groupId && dto.groupId !== col.group?.id) {
      const group = await this.groupRepo.findOne({
        where: { id: dto.groupId },
      });
      if (!group) throw new BadRequestException("Invalid groupId");
      col.group = group;
    }

    col.key = dto.key.trim();
    col.label = dto.label.trim();
    col.description = dto.description?.trim();
    col.format = dto.format;
    col.source = dto.source;
    col.defaultWidth = dto.defaultWidth;

    try {
      return await this.colRepo.save(col);
    } catch (e: any) {
      if (e?.code === "23505") {
        throw new ConflictException(`Column key "${dto.key}" already exists`);
      }
      throw e;
    }
  }

  async remove(id: number) {
    const res = await this.colRepo.delete(id);
    if (!res.affected) throw new NotFoundException("Column not found");
    return { success: true };
  }
}
