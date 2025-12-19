import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, IsNull, Repository } from "typeorm";
import { ColumnDef } from "../../domain/entities/column.entity";
import {
  TableConfig,
  TableConfigScope,
} from "../../domain/entities/table-config.entity";
import { TableConfigActive } from "../../domain/entities/table-config-active.entity";
import { GetActiveConfigQueryDto } from "../dto/get-active-config.dto";
import { TableConfigWithColumnMetas } from "../types/table-config-with-column-metas.type";
import { GetAllowedConfigsUseCase } from "./get-allowed-configs.usecase";

@Injectable()
export class GetActiveConfigUseCase {
  private readonly logger = new Logger(GetActiveConfigUseCase.name);

  constructor(
    @InjectRepository(TableConfigActive)
    private readonly activeRepo: Repository<TableConfigActive>,
    @InjectRepository(TableConfig)
    private readonly cfgRepo: Repository<TableConfig>,
    @InjectRepository(ColumnDef)
    private readonly colRepo: Repository<ColumnDef>,
    private readonly getAllowedConfigsUseCase: GetAllowedConfigsUseCase,
  ) {}

  /**
   * Lấy bản ghi "cấu hình đang chọn" theo user & source.
   *
   * @param userId - User ID
   * @param q - GetActiveConfigQueryDto
   * @returns TableConfigWithColumnMetas hoặc null
   */
  async execute(
    userId: string,
    q: GetActiveConfigQueryDto,
  ): Promise<TableConfigWithColumnMetas | null> {
    // 1) Tìm bản ghi active theo (userId, source)
    const rec = await this.activeRepo.findOne({
      where: { userId, source: q.source },
      relations: { config: true },
    });

    // 2) Nếu có active và hợp lệ → dùng config của active
    if (rec?.config) {
      const allowed = await this.getAllowedConfigsUseCase.execute(
        userId,
        q.source,
      );
      if (allowed.some((c) => c.id === rec.configId)) {
        const ids = Array.from(
          new Set((rec.config.columns ?? []).map((c) => c.columnId)),
        );
        const metas = ids.length
          ? await this.colRepo.findBy({ id: In(ids) })
          : [];
        const configWithMetas = rec.config as TableConfigWithColumnMetas;
        configWithMetas.columnMetas = metas;
        return configWithMetas;
      }
    }

    // 3) Fallback: lấy GLOBAL mới nhất theo source
    const fallback = await this.cfgRepo.findOne({
      where: { scope: TableConfigScope.GLOBAL, source: q.source },
      order: { updatedAt: "DESC", id: "DESC" },
    });
    if (!fallback) return null;

    const ids = Array.from(
      new Set((fallback.columns ?? []).map((c) => c.columnId)),
    );
    const metas = ids.length ? await this.colRepo.findBy({ id: In(ids) }) : [];

    const configWithMetas = fallback as TableConfigWithColumnMetas;
    configWithMetas.columnMetas = metas;
    return configWithMetas;
  }
}
