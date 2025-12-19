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
        // Build dynamic OR conditions bằng JSON_CONTAINS
        const orWhere = sources
          .map((_, i) => `JSON_CONTAINS(column.sources, :src${i})`)
          .join(" OR ");

        const params = sources.reduce(
          (acc, s, i) => ({
            ...acc,
            [`src${i}`]: JSON.stringify(s), // phải stringify để thành '"campaigns"'
          }),
          {},
        );

        qb.andWhere(`(${orWhere})`, params);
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
