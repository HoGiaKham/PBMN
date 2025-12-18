import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { TTL_SHORT } from "src/shared/value-objects/cache.constants";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { Repository } from "typeorm";
import { ColumnGroup } from "../../domain/entities/column-group.entity";
import { MetadataOptions } from "../../types/meta-data-options.type";

@Injectable()
export class GetMetadataUseCase {
  private readonly logger = new Logger(GetMetadataUseCase.name);

  constructor(
    private readonly cacheService: CacheService,
    @InjectRepository(ColumnGroup)
    private readonly groupRepo: Repository<ColumnGroup>,
  ) {}

  /**
   * Lấy metadata cấu hình cột (nhóm cột, và tuỳ chọn kèm danh sách cột con).
   *
   * @param options - MetadataOptions
   * @returns Danh sách ColumnGroup (đã sort theo sortOrder, id).
   */
  async execute(options: MetadataOptions): Promise<ColumnGroup[]> {
    const { withColumns = true, enable, enableWorkflow, sources } = options;
    const cacheKey = buildCacheKey("table_config", options);

    const cached = await this.cacheService.get<ColumnGroup[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const qb = this.groupRepo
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
        // build dynamic OR conditions bằng JSON_CONTAINS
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

    const data = await qb.getMany();

    await this.cacheService.set(cacheKey, data, {
      ttlSeconds: TTL_SHORT,
      tags: [],
    });

    return data;
  }
}

