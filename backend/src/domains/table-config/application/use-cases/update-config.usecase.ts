import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { In, Repository } from "typeorm";
import { ColumnDef } from "../../domain/entities/column.entity";
import { TableConfig } from "../../domain/entities/table-config.entity";
import { UpsertTableConfigDto } from "../dto/upsert-table-config.dto";

@Injectable()
export class UpdateConfigUseCase {
  private readonly logger = new Logger(UpdateConfigUseCase.name);

  constructor(
    private readonly cacheService: CacheService,
    @InjectRepository(TableConfig)
    private readonly cfgRepo: Repository<TableConfig>,
    @InjectRepository(ColumnDef)
    private readonly colRepo: Repository<ColumnDef>,
  ) {}

  /**
   * Cập nhật một cấu hình bảng theo id.
   *
   * @param userId - User ID
   * @param id - Config ID
   * @param dto - UpsertTableConfigDto
   * @returns Bản ghi TableConfig sau khi cập nhật.
   */
  async execute(
    userId: string,
    id: string,
    dto: UpsertTableConfigDto,
  ): Promise<TableConfig> {
    await this.cacheService.deleteKeysByTag(`table_config:user`);
    const exists = await this.cfgRepo.findOne({ where: { id } });
    if (!exists) throw new NotFoundException("TableConfig not found");

    // Cho phép: GLOBAL (ownerId === null) hoặc đúng owner
    // Cấm: không phải owner với config user-owned
    if (exists.ownerId !== null && exists.ownerId !== userId) {
      // dùng 404 để tránh lộ thông tin
      throw new NotFoundException("TableConfig not found");
    }

    await this.validateColumnIds(dto.columns?.map((c) => c.columnId) ?? []);
    const normalized = this.normalizeColumns(dto.columns);

    // Cho phép đổi tên + cột
    exists.name = dto.name;
    exists.columns = normalized;

    return this.cfgRepo.save(exists);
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

