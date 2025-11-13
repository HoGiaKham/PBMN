// src/features/columns/services/columns.service.ts
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { FilterColumnDto } from "./dto/filter-column.dto";
import { UpsertColumnDto } from "./dto/upsert-column.dto";
import { ColumnGroup } from "./entities/column-group.entity";
import { ColumnDef } from "./entities/column.entity";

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

    const qb = this.colRepo
      .createQueryBuilder("column")
      .leftJoinAndSelect("column.group", "group")
      .orderBy("column.createdAt", "DESC")
      .skip((page - 1) * limit)
      .take(limit);

    if (groupId) {
      qb.andWhere("group.id = :groupId", { groupId });
    }

    if (format) {
      qb.andWhere("column.format = :format", { format });
    }

    if (enable !== undefined) {
      qb.andWhere("column.enable = :enable", { enable });
    }

    if (enableWorkflow !== undefined) {
      qb.andWhere("column.enableWorkflow = :enableWorkflow", {
        enableWorkflow,
      });
    }

    if (source) {
      // MySQL JSON_CONTAINS(column.sources, '"ads"')
      qb.andWhere("JSON_CONTAINS(column.sources, :source)", {
        source: `"${source}"`,
      });
    }

    if (key || label) {
      if (key && label) {
        qb.andWhere("(column.key LIKE :key OR column.label LIKE :label)", {
          key: `%${key}%`,
          label: `%${label}%`,
        });
      } else if (key) {
        qb.andWhere("column.key LIKE :key", { key: `%${key}%` });
      } else if (label) {
        qb.andWhere("column.label LIKE :label", { label: `%${label}%` });
      }
    }

    const [data, total] = await qb.getManyAndCount();

    return { data, total, page, limit };
  }

  async findOne(id: string) {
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
      keys: dto.keys,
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

  async update(id: string, dto: UpsertColumnDto) {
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
    col.keys = dto.keys ?? [];

    try {
      return await this.colRepo.save(col);
    } catch (e: any) {
      if (e?.code === "23505") {
        throw new ConflictException(`Column key "${dto.key}" already exists`);
      }
      throw e;
    }
  }

  async remove(id: string) {
    const res = await this.colRepo.delete(id);
    if (!res.affected) throw new NotFoundException("Column not found");
    return { success: true };
  }
}
