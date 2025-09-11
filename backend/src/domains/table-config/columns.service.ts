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
    const {
      page = 1,
      limit = 20,
      key,
      label,
      groupId,
      format,
      source,
      enable,
      enableWorkflow,
    } = query;
    const baseWhere: any = {};

    if (groupId) baseWhere.group = { id: groupId };
    if (format) baseWhere.format = format;
    if (source) baseWhere.source = source;
    if (enable !== undefined) baseWhere.enable = enable;
    if (enableWorkflow !== undefined) baseWhere.enableWorkflow = enableWorkflow;

    const searchConditions: any[] = [];

    // OR condition cho key và label
    if (key) {
      searchConditions.push({ ...baseWhere, key: ILike(`%${key}%`) });
    }
    if (label) {
      searchConditions.push({ ...baseWhere, label: ILike(`%${label}%`) });
    }

    let finalWhere: any = baseWhere;
    if (searchConditions.length > 0) {
      finalWhere = searchConditions;
    }

    const [data, total] = await this.colRepo.findAndCount({
      where: finalWhere,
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
      sources: dto.sources,
      defaultWidth: dto.defaultWidth,
      group,
      enable: dto.enable,
      enableWorkflow: dto.enableWorkflow,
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
    col.sources = dto.sources;
    col.defaultWidth = dto.defaultWidth;
    col.enable = dto.enable;
    col.enableWorkflow = dto.enableWorkflow;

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
