import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { TTL_DEFAULT } from "src/shared/value-objects/cache.constants";
import { IsNull, Repository } from "typeorm";
import {
  TableConfig,
  TableConfigScope,
} from "../../domain/entities/table-config.entity";
import { TableConfigSource } from "../enums";

@Injectable()
export class GetAllConfigsUseCase {
  private readonly logger = new Logger(GetAllConfigsUseCase.name);

  constructor(
    private readonly cacheService: CacheService,
    @InjectRepository(TableConfig)
    private readonly cfgRepo: Repository<TableConfig>,
  ) {}

  /**
   * Lấy tất cả cấu hình bảng theo điều kiện (ownerId, scope).
   *
   * @param userId - User ID
   * @param source - TableConfigSource
   * @returns Danh sách TableConfig, sort theo updatedAt DESC, id DESC.
   */
  async execute(
    userId: string,
    source: TableConfigSource,
  ): Promise<TableConfig[]> {
    const cacheKey = `table_config:user:${userId}:source:${source}`;

    const cached = await this.cacheService.get<TableConfig[]>(cacheKey);

    if (cached) {
      return cached;
    }

    const data = await this.cfgRepo.find({
      where: [
        { scope: TableConfigScope.GLOBAL, ownerId: IsNull(), source },
        { scope: TableConfigScope.USER, ownerId: userId, source },
      ],
      order: { updatedAt: "DESC", id: "DESC" },
    });

    await this.cacheService.set(cacheKey, data, {
      ttlSeconds: TTL_DEFAULT,
      tags: [`table_config:user`],
    });

    return data;
  }
}
