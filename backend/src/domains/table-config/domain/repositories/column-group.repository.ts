import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ColumnGroup } from "../entities/column-group.entity";
import { IColumnGroupRepository } from "./column-group.repository.interface";
import { MetadataOptions } from "../../application/types/meta-data-options.type";

/**
 * Repository implementation cho ColumnGroup
 * Chứa logic query phức tạp liên quan đến ColumnGroup
 */
@Injectable()
export class ColumnGroupRepository implements IColumnGroupRepository {
  constructor(
    @InjectRepository(ColumnGroup)
    private readonly repository: Repository<ColumnGroup>,
  ) {}

  /**
   * Tìm tất cả column groups với metadata options
   * Logic query phức tạp được tách ra repository
   */
  async findMetadata(options: MetadataOptions): Promise<ColumnGroup[]> {
    const { withColumns = true, enable, enableWorkflow, sources } = options;

    const qb = this.repository
      .createQueryBuilder("group")
      .orderBy("group.sortOrder", "ASC")
      .addOrderBy("group.id", "ASC");

    if (withColumns) {
      qb.leftJoinAndSelect("group.columns", "column");

      if (enable !== undefined) {
        qb.andWhere("column.enable = :enable", { enable });
      }

      if (enableWorkflow !== undefined) {
        qb.andWhere("column.enableWorkflow = :enableWorkflow", {
          enableWorkflow,
        });
      }

      if (sources?.length) {
        // Build dynamic OR conditions using PostgreSQL JSONB array elements
        // PostgreSQL: Check if any element in the JSON array matches the source value
        // Cast column.sources to jsonb first since the column type is json
        const conditions: string[] = [];
        const params: Record<string, string> = {};

        sources.forEach((s, index) => {
          const paramKey = `source${index}`;
          params[paramKey] = s;
          // Cast to jsonb first, then use jsonb_array_elements_text to extract array elements as text and compare
          conditions.push(
            `EXISTS (SELECT 1 FROM jsonb_array_elements_text(column.sources::jsonb) AS elem WHERE elem = :${paramKey})`,
          );
        });

        qb.andWhere(`(${conditions.join(" OR ")})`, params);
      }
    }

    return qb.getMany();
  }

  async findAll(): Promise<ColumnGroup[]> {
    return this.repository.find({
      order: { sortOrder: "ASC", id: "ASC" },
    });
  }

  async findById(id: string): Promise<ColumnGroup | null> {
    return this.repository.findOne({
      where: { id },
      relations: ["columns"],
    });
  }
}
