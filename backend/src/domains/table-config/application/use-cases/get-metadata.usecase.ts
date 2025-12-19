import { Inject, Injectable, Logger } from "@nestjs/common";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { TTL_SHORT } from "src/shared/value-objects/cache.constants";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { ColumnGroup } from "../../domain/entities/column-group.entity";
import { MetadataOptions } from "../types/meta-data-options.type";
import {
  IColumnGroupRepository,
  COLUMN_GROUP_REPOSITORY_TOKEN,
} from "../../domain/repositories/column-group.repository.interface";

/**
 * Use case: Lấy metadata cấu hình cột
 *
 * Responsibilities:
 * - Orchestrate business logic
 * - Handle caching
 * - Delegate data access to repository
 */
@Injectable()
export class GetMetadataUseCase {
  private readonly logger = new Logger(GetMetadataUseCase.name);

  constructor(
    private readonly cacheService: CacheService,
    @Inject(COLUMN_GROUP_REPOSITORY_TOKEN)
    private readonly columnGroupRepository: IColumnGroupRepository,
  ) {}

  /**
   * Lấy metadata cấu hình cột (nhóm cột, và tuỳ chọn kèm danh sách cột con).
   *
   * @param options - MetadataOptions
   * @returns Danh sách ColumnGroup (đã sort theo sortOrder, id).
   */
  async execute(options: MetadataOptions): Promise<ColumnGroup[]> {
    const cacheKey = buildCacheKey("table_config", options);

    // Check cache first
    const cached = await this.cacheService.get<ColumnGroup[]>(cacheKey);
    if (cached) {
      return cached;
    }

    // Delegate to repository for data access
    const data = await this.columnGroupRepository.findMetadata(options);

    // Cache the result
    await this.cacheService.set(cacheKey, data, {
      ttlSeconds: TTL_SHORT,
      tags: [],
    });

    return data;
  }
}
