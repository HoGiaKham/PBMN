import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { TTL_DEFAULT } from "src/shared/value-objects/cache.constants";
import { IsNull, Repository } from "typeorm";
import {
  TableConfig,
  TableConfigScope,
} from "../../domain/entities/table-config.entity";

@Injectable()
export class GetAllowedConfigsUseCase {
  private readonly logger = new Logger(GetAllowedConfigsUseCase.name);

  constructor(
    private readonly cacheService: CacheService,
    @InjectRepository(TableConfig)
    private readonly cfgRepo: Repository<TableConfig>,
  ) {}

  /**
   * Liệt kê danh sách cấu hình "được phép" đối với một user.
   *
   * @param userId - User ID
   * @param source - Source string
   * @returns Mảng cấu hình gồm:
   *  - Các cấu hình scope GLOBAL (dùng chung), và
   *  - Các cấu hình do chính user sở hữu (ownerId = userId).
   */
  async execute(userId: string, source: string): Promise<TableConfig[]> {
    const cacheKey = `table_config:user:${userId}:source:${source}:allowed`;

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
