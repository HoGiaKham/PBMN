import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ColumnDef } from "../../domain/entities/column.entity";
import { FilterColumnDto } from "../dto/filter-column.dto";

@Injectable()
export class FindAllColumnsUseCase {
  private readonly logger = new Logger(FindAllColumnsUseCase.name);

  constructor(
    @InjectRepository(ColumnDef)
    private readonly colRepo: Repository<ColumnDef>,
  ) {}

  /**
   * Find all columns
   *
   * @param query - FilterColumnDto
   * @returns Paginated result
   */
  async execute(query: FilterColumnDto) {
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
}

