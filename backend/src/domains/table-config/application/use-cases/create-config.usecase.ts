import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { In, Repository } from "typeorm";
import { ColumnDef } from "../../domain/entities/column.entity";
import {
  TableConfig,
  TableConfigScope,
} from "../../domain/entities/table-config.entity";
import { UpsertTableConfigDto } from "../dto/upsert-table-config.dto";

@Injectable()
export class CreateConfigUseCase {
  private readonly logger = new Logger(CreateConfigUseCase.name);

  constructor(
    private readonly cacheService: CacheService,
    @InjectRepository(TableConfig)
    private readonly cfgRepo: Repository<TableConfig>,
    @InjectRepository(ColumnDef)
    private readonly colRepo: Repository<ColumnDef>,
  ) {}

  /**
   * Tạo mới một cấu hình bảng.
   *
   * @param userId - User ID
   * @param dto - UpsertTableConfigDto
   * @returns Bản ghi TableConfig sau khi lưu.
   */
  async execute(
    userId: string,
    dto: UpsertTableConfigDto,
  ): Promise<TableConfig> {
    await this.cacheService.deleteKeysByTag(`table_config:user`);
    await this.validateColumnIds(dto.columns?.map((c) => c.columnId) ?? []);
    const normalized = this.normalizeColumns(dto.columns);

    const cfg = this.cfgRepo.create({
      name: dto.name,
      ownerId: dto.scope === TableConfigScope.USER ? userId : null,
      scope: dto.scope,
      source: dto.source,
      columns: normalized,
    });

    return this.cfgRepo.save(cfg);
  }

  private normalizeColumns(items: UpsertTableConfigDto["columns"]) {
    if (!Array.isArray(items) || items.length === 0) {
      return [];
    }

    // Chuẩn hóa thứ tự liên tục 0..n-1
    const sorted = [...items].sort((a, b) => a.orderIndex - b.orderIndex);
    return sorted.map((it, idx) => {
      const base: any = {
        columnId: it.columnId,
        orderIndex: idx,
      };
      if (typeof it.width === "number") base.width = it.width;
      return base;
    });
  }

  private async validateColumnIds(ids: string[]) {
    if (!ids.length) return;
    const found = await this.colRepo.findBy({ id: In(ids) });
    if (found.length !== ids.length) {
      const foundIds = new Set(found.map((f) => f.id));
      const missing = ids.filter((i) => !foundIds.has(i));
      throw new BadRequestException(`Invalid columnId: ${missing.join(", ")}`);
    }
  }
}
