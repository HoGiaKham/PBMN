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
  constructor(
    @InjectRepository(ColumnGroup) private readonly groupRepo: Repository<ColumnGroup>,
    @InjectRepository(ColumnDef) private readonly colRepo: Repository<ColumnDef>,
    @InjectRepository(TableConfig) private readonly cfgRepo: Repository<TableConfig>,
    @InjectRepository(TableConfigActive) private readonly activeRepo: Repository<TableConfigActive>,

  ) { }

  // ------ Metadata (read-only) ------
  async getMetadata(withColumns = true) {
    return this.groupRepo.find({
      order: { sortOrder: 'ASC', id: 'ASC' },
      relations: withColumns ? { columns: true } : undefined,
    });
  }

  // ------ TableConfig CRUD ------
  async listConfigs(q: ListTableConfigQueryDto) {
    const where: FindOptionsWhere<TableConfig> = {};
    if (q?.ownerId !== undefined) where.ownerId = q.ownerId;
    if (q?.scope) where.scope = q.scope;

    return this.cfgRepo.find({
      where,
      order: { updatedAt: 'DESC', id: 'DESC' },
    });
  }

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

  async deleteConfig(id: number) {
    const res = await this.cfgRepo.delete(id);
    if (!res.affected) throw new NotFoundException('TableConfig not found');
    return { success: true };
  }

  async getConfig(id: number) {
    const cfg = await this.cfgRepo.findOne({ where: { id } });
    if (!cfg) throw new NotFoundException('TableConfig not found');
    return cfg;
  }

  // ------ Helpers ------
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

  private async validateColumnIds(ids: number[]) {
    if (!ids.length) return;
    const found = await this.colRepo.findBy({ id: In(ids) });
    if (found.length !== ids.length) {
      const foundIds = new Set(found.map(f => f.id));
      const missing = ids.filter(i => !foundIds.has(i));
      throw new BadRequestException(`Invalid columnId: ${missing.join(', ')}`);
    }
  }

  async listAllowedConfigs(userId: number) {
    return this.cfgRepo.find({
      where: [
        { scope: TableConfigScope.GLOBAL },      // global dùng chung
        { ownerId: userId },                     // của user
      ],
      order: { updatedAt: 'DESC', id: 'DESC' },
    });
  }

  // ===== Active config: GET =====
  async getActiveConfig(q: GetActiveConfigQueryDto) {
    const rec = await this.activeRepo.findOne({
      where: { userId: q.userId, context: q.context },
      relations: { config: true },
    });
    if (!rec) return null;

    // đảm bảo config vẫn còn và được phép với user
    const allowed = await this.listAllowedConfigs(q.userId);
    if (!allowed.some(c => c.id === rec.configId)) {
      // nếu config không còn hợp lệ → trả null (hoặc tự sửa: gán về null)
      return null;
    }
    return rec;
  }

  // ===== Active config: SET/UPSERT =====
  async setActiveConfig(dto: SetActiveConfigDto) {
    // validate configId hợp lệ & được phép với user
    const cfg = await this.cfgRepo.findOne({ where: { id: dto.configId } });
    if (!cfg) throw new NotFoundException('Config not found');

    const allowed = await this.listAllowedConfigs(dto.userId);
    if (!allowed.some(c => c.id === cfg.id)) {
      throw new ForbiddenException('Config is not allowed for this user');
    }

    // upsert by unique (userId, context)
    let rec = await this.activeRepo.findOne({ where: { userId: dto.userId, context: dto.context } });
    if (!rec) {
      rec = this.activeRepo.create({
        userId: dto.userId,
        context: dto.context,
        configId: dto.configId,
      });
    } else {
      rec.configId = dto.configId;
    }
    return this.activeRepo.save(rec);
  }
}
