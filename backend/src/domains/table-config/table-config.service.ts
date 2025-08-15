import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, In, Repository } from 'typeorm';
import { ListTableConfigQueryDto } from './dto/list-table-config.dto';
import { UpsertTableConfigDto } from './dto/upsert-table-config.dto';
import { ColumnGroup } from './entities/column-group.entity';
import { ColumnDef } from './entities/column.entity';
import { TableConfig, TableConfigScope } from './entities/table-config.entity';
import { GetActiveConfigQueryDto } from './dto/get-active-config.dto';
import { TableConfigActive } from './entities/table-config-active.entity';
import { SetActiveConfigDto } from './dto/set-active-config.dto';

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
    @InjectRepository(ColumnGroup) private readonly groupRepo: Repository<ColumnGroup>,
    @InjectRepository(ColumnDef) private readonly colRepo: Repository<ColumnDef>,
    @InjectRepository(TableConfig) private readonly cfgRepo: Repository<TableConfig>,
    @InjectRepository(TableConfigActive) private readonly activeRepo: Repository<TableConfigActive>,
  ) { }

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
  async getMetadata(withColumns = true) {
    return this.groupRepo.find({
      order: { sortOrder: 'ASC', id: 'ASC' },
      relations: withColumns ? { columns: true } : undefined,
    });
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
  async getAllConfigs(q: ListTableConfigQueryDto) {
    const where: FindOptionsWhere<TableConfig> = {};
    if (q?.ownerId !== undefined) where.ownerId = q.ownerId;
    if (q?.scope) where.scope = q.scope;

    return this.cfgRepo.find({
      where,
      order: { updatedAt: 'DESC', id: 'DESC' },
    });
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
  async createConfig(dto: UpsertTableConfigDto) {
    await this.validateColumnIds(dto.columns?.map(c => c.columnId) ?? []);
    const normalized = this.normalizeColumns(dto.columns);

    const cfg = this.cfgRepo.create({
      name: dto.name,
      ownerId: dto.ownerId ?? null,
      scope: dto.scope,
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
  async updateConfig(id: number, dto: UpsertTableConfigDto) {
    const exists = await this.cfgRepo.findOne({ where: { id } });
    if (!exists) throw new NotFoundException('TableConfig not found');

    await this.validateColumnIds(dto.columns?.map(c => c.columnId) ?? []);
    const normalized = this.normalizeColumns(dto.columns);

    exists.name = dto.name;
    exists.ownerId = dto.ownerId ?? null;
    exists.scope = dto.scope;
    exists.columns = normalized;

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
  async deleteConfig(id: number) {
    const res = await this.cfgRepo.delete(id);
    if (!res.affected) throw new NotFoundException('TableConfig not found');
    return { success: true };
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
  private normalizeColumns(items: UpsertTableConfigDto['columns']) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new BadRequestException('Columns payload is empty');
    }
    // Chuẩn hóa thứ tự liên tục 0..n-1
    const sorted = [...items].sort((a, b) => a.orderIndex - b.orderIndex);
    return sorted.map((it, idx) => {
      const base: any = {
        columnId: it.columnId,
        selected: !!it.selected,
        visible: !!it.visible,
        orderIndex: idx,
      };
      if (typeof it.width === 'number') base.width = it.width;
      if (typeof it.pinned === 'boolean') base.pinned = it.pinned;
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
  private async validateColumnIds(ids: number[]) {
    if (!ids.length) return;
    const found = await this.colRepo.findBy({ id: In(ids) });
    if (found.length !== ids.length) {
      const foundIds = new Set(found.map(f => f.id));
      const missing = ids.filter(i => !foundIds.has(i));
      throw new BadRequestException(`Invalid columnId: ${missing.join(', ')}`);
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
  async getAllowedConfigs(userId: number, source: string) {
    return this.cfgRepo.find({
      where: [
        { scope: TableConfigScope.GLOBAL }, // global dùng chung
        { ownerId: In([userId, null]) },         // của user
        { source: source }
      ],
      order: { updatedAt: 'DESC', id: 'DESC' },
    });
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
  async getActiveConfig(userId: number, q: GetActiveConfigQueryDto): Promise<TableConfig | null> {
    // Tìm bản ghi active theo (userId, source)
    const rec = await this.activeRepo.findOne({
      where: { userId: userId, source: q.source },
      relations: { config: true },
    });

    // Nếu có rec và config hợp lệ trong danh sách allowed → trả về rec.config
    if (rec?.config) {
      const allowed = await this.getAllowedConfigs(userId, q.source);
      if (allowed.some(c => c.id === rec.configId)) {
        return rec.config; // active hợp lệ
      }
    }

    // Fallback: lấy GLOBAL config mới nhất theo đúng source
    const fallback = await this.cfgRepo.findOne({
      where: { scope: TableConfigScope.GLOBAL, source: q.source },
    });

    console.log(fallback);


    return fallback ?? null;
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
  async setActiveConfig(dto: SetActiveConfigDto) {
    // validate configId hợp lệ & được phép với user
    const cfg = await this.cfgRepo.findOne({ where: { id: dto.configId } });
    if (!cfg) throw new NotFoundException('Config not found');

    const allowed = await this.getAllowedConfigs(dto.userId, dto.source);
    if (!allowed.some(c => c.id === cfg.id)) {
      throw new ForbiddenException('Config is not allowed for this user');
    }

    // upsert by unique (userId, source)
    let rec = await this.activeRepo.findOne({ where: { userId: dto.userId, source: dto.source } });
    if (!rec) {
      rec = this.activeRepo.create({
        userId: dto.userId,
        source: dto.source,
        configId: dto.configId,
      });
    } else {
      rec.configId = dto.configId;
    }
    return this.activeRepo.save(rec);
  }
}
