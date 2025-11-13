import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { In, IsNull, Repository } from "typeorm";
import { GetActiveConfigQueryDto } from "./dto/get-active-config.dto";
import { SetActiveConfigDto } from "./dto/set-active-config.dto";
import { UpsertTableConfigDto } from "./dto/upsert-table-config.dto";
import { ColumnGroup } from "./entities/column-group.entity";
import { ColumnDef } from "./entities/column.entity";
import { TableConfigActive } from "./entities/table-config-active.entity";
import { TableConfig, TableConfigScope } from "./entities/table-config.entity";
import { TableConfigSource } from "./enums";
import { TableConfigWithColumnMetas } from "./table-config-with-column-metas";
import {
  TTL_DEFAULT,
  TTL_SHORT,
} from "src/shared/value-objects/cache.constants";
import { MetadataOptions } from "./types/meta-data-options.type";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";

@Injectable()
export class TableConfigService {
  /**
   * @constructor
   * @description
   *  - groupRepo: thao tác metadata nhóm cột (đọc danh mục nhóm + cột con).
   *  - colRepo: thao tác metadata cột (để validate id cột hợp lệ).
   *  - cfgRepo: CRUD cấu hình bảng (TableConfig).
   *  - activeRepo: lưu “cấu hình đang chọn” theo user & bối cảnh (source).
   */
  constructor(
    private readonly cacheService: CacheService,
    @InjectRepository(ColumnGroup)
    private readonly groupRepo: Repository<ColumnGroup>,
    @InjectRepository(ColumnDef)
    private readonly colRepo: Repository<ColumnDef>,
    @InjectRepository(TableConfig)
    private readonly cfgRepo: Repository<TableConfig>,
    @InjectRepository(TableConfigActive)
    private readonly activeRepo: Repository<TableConfigActive>,
  ) {}

  // ------ Metadata (read-only) ------

  /**
   * Lấy metadata cấu hình cột (nhóm cột, và tuỳ chọn kèm danh sách cột con).
   *
   * @param withColumns - Có include quan hệ columns hay không (mặc định: true).
   * @returns Danh sách ColumnGroup (đã sort theo sortOrder, id).
   *
   * @example
   * const groups = await service.getMetadata(); // trả về nhóm + cột
   *
   * @note
   *  - Chỉ đọc metadata, không có quyền/lọc theo user.
   */
  async getMetadata(options: MetadataOptions): Promise<ColumnGroup[]> {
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

  // ------ TableConfig CRUD ------

  /**
   * Lấy tất cả cấu hình bảng theo điều kiện (ownerId, scope).
   *
   * @param q - DTO lọc danh sách: { ownerId?, scope? }.
   * @returns Danh sách TableConfig, sort theo updatedAt DESC, id DESC.
   *
   * @example
   * const list = await service.getAllConfigs({ ownerId: 123, scope: 'USER' });
   *
   * @note
   *  - Không kiểm tra quyền chi tiết tại đây (có thể nên lọc theo user hiện tại ở tầng controller/guard).
   */
  async getAllConfigs(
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

  /**
   * Tạo mới một cấu hình bảng.
   *
   * @param dto - { name, ownerId?, scope, columns[] }
   * @returns Bản ghi TableConfig sau khi lưu.
   *
   * @throws BadRequestException - Nếu columns rỗng/invalid (hoặc chứa columnId không hợp lệ).
   *
   * @behavior
   *  - Validate các columnId tồn tại trong metadata.
   *  - Chuẩn hoá thứ tự cột (orderIndex) liên tục 0..n-1 trước khi lưu.
   */
  async createConfig(userId: string, dto: UpsertTableConfigDto) {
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

  /**
   * Cập nhật một cấu hình bảng theo id.
   *
   * @param id  - Id cấu hình cần cập nhật.
   * @param dto - { name, ownerId?, scope, columns[] }
   * @returns Bản ghi TableConfig sau khi cập nhật.
   *
   * @throws NotFoundException    - Nếu không tìm thấy config.
   * @throws BadRequestException  - Nếu columns rỗng/invalid (hoặc columnId sai).
   *
   * @behavior
   *  - Validate columnId.
   *  - Chuẩn hoá thứ tự cột trước khi lưu.
   *  - Ghi đè toàn bộ fields liên quan (name, ownerId, scope, columns).
   */
  async updateConfig(userId: string, id: string, dto: UpsertTableConfigDto) {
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

    // Không cho phép tự ý đổi owner/scope từ client
    // exists.ownerId = exists.ownerId;
    // exists.scope   = exists.scope;

    return this.cfgRepo.save(exists);
  }

  /**
   * Xoá một cấu hình bảng theo id.
   *
   * @param id - Id cấu hình.
   * @returns { success: true } nếu xoá thành công.
   *
   * @throws NotFoundException - Nếu không tồn tại cấu hình.
   *
   * @note
   *  - Không tự động “gỡ” cấu hình active đang trỏ tới id này (nếu có).
   *    Tầng gọi nên xử lý trường hợp active config trở nên không hợp lệ.
   */
  async deleteConfig(userId: string, id: string): Promise<HttpResult> {
    await this.cacheService.deleteKeysByTag(`table_config:user`);
    // Xoá chỉ khi id và ownerId trùng user → GLOBAL (ownerId=null) sẽ không bị xoá
    const res = await this.cfgRepo.delete({ id, ownerId: userId });
    if (!res.affected) {
      // Ẩn thông tin tồn tại/không có quyền
      throw new NotFoundException("TableConfig not found");
    }
    return { success: true, message: "Delete successfully" };
  }

  // ------ Helpers ------

  /**
   * Chuẩn hoá danh sách cột trước khi lưu DB.
   *
   * @param items - Mảng cột gồm { columnId, selected, visible, orderIndex, width?, pinned? }.
   * @returns Mảng đã chuẩn hoá với orderIndex liên tục từ 0..n-1, giữ width/pinned nếu có.
   *
   * @throws BadRequestException - Nếu mảng cột rỗng/không hợp lệ.
   *
   * @behavior
   *  - Sắp xếp theo orderIndex hiện tại, sau đó gán lại orderIndex theo thứ tự mới 0..n-1.
   *  - Ép kiểu boolean cho selected/visible.
   */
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

  /**
   * Kiểm tra các columnId có tồn tại trong metadata hay không.
   *
   * @param ids - Danh sách id cột cần kiểm tra.
   * @returns void (ném lỗi nếu có id không hợp lệ).
   *
   * @throws BadRequestException - Nếu có columnId không tồn tại.
   *
   * @performance
   *  - Dùng truy vấn IN(ids) một lần để đối chiếu.
   */
  private async validateColumnIds(ids: string[]) {
    if (!ids.length) return;
    const found = await this.colRepo.findBy({ id: In(ids) });
    if (found.length !== ids.length) {
      const foundIds = new Set(found.map((f) => f.id));
      const missing = ids.filter((i) => !foundIds.has(i));
      throw new BadRequestException(`Invalid columnId: ${missing.join(", ")}`);
    }
  }

  /**
   * Liệt kê danh sách cấu hình “được phép” đối với một user.
   *
   * @param userId - Id người dùng.
   * @returns Mảng cấu hình gồm:
   *  - Các cấu hình scope GLOBAL (dùng chung), và
   *  - Các cấu hình do chính user sở hữu (ownerId = userId).
   *
   * @note
   *  - Thứ tự: updatedAt DESC, id DESC (mới nhất trước).
   */
  async getAllowedConfigs(userId: string, source: string) {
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

  /**
   * Lấy bản ghi “cấu hình đang chọn” theo user & source.
   *
   * @param q - { userId, source } (DTO).
   * @returns Bản ghi TableConfigActive (kèm quan hệ config) hoặc null nếu chưa thiết lập/hết hợp lệ.
   *
   * @behavior
   *  - Load bản ghi active theo (userId, source).
   *  - Kiểm tra configId trong bản ghi active có còn thuộc danh sách allowed của user hay không.
   *    - Nếu KHÔNG còn hợp lệ → trả về null (không tự sửa bản ghi).
   *
   * @note
   *  - “source” có thể là phạm vi như 'campaigns' | 'adsets' | 'ads'.
   */
  async getActiveConfig(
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
      const allowed = await this.getAllowedConfigs(userId, q.source);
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

  /**
   * Thiết lập/Thay đổi “cấu hình đang chọn” theo user & source (UPSERT).
   *
   * @param dto - { userId, source, configId }.
   * @returns Bản ghi TableConfigActive sau khi lưu.
   *
   * @throws NotFoundException   - Nếu configId không tồn tại.
   * @throws ForbiddenException  - Nếu configId không thuộc danh sách allowed của user.
   *
   * @behavior
   *  - Validate configId tồn tại.
   *  - Kiểm tra configId có nằm trong allowed (GLOBAL hoặc ownerId = user).
   *  - Upsert theo khoá (userId, source):
   *      - Nếu chưa có -> tạo mới.
   *      - Nếu đã có -> cập nhật configId.
   */
  async setActiveConfig(userId: string, dto: SetActiveConfigDto) {
    // validate configId hợp lệ & được phép với user
    const cfg = await this.cfgRepo.findOne({ where: { id: dto.configId } });
    if (!cfg) throw new NotFoundException("Config not found");

    const allowed = await this.getAllowedConfigs(userId, dto.source);

    if (!allowed.some((c) => c.id === cfg.id)) {
      throw new ForbiddenException("Config is not allowed for this user");
    }

    // upsert by unique (userId, source)
    let rec = await this.activeRepo.findOne({
      where: { userId, source: dto.source },
    });
    if (!rec) {
      rec = this.activeRepo.create({
        userId,
        source: dto.source,
        configId: dto.configId,
      });
    } else {
      rec.configId = dto.configId;
    }
    return this.activeRepo.save(rec);
  }
}
