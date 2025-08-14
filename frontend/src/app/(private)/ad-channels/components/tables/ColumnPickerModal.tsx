'use client';

import Modal from '@/components/ui/Modal';
import SearchInput from '@/components/ui/SearchInput';
import { UpsertTableConfigDto } from '@/features/table-config/dto/upsert-table-config.dto';
import {
  createTableConfig,
  deleteTableConfig,
  updateTableConfig,
} from '@/features/table-config/services/table-config-service';
import {
  ColumnDef,
  ColumnGroup,
  TableConfig,
  TableConfigColumn,
  TableConfigScope,
} from '@/features/table-config/types';
import clsx from 'clsx';
import { PenLine, Save, Settings2, Trash, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAdChannelsTableConfig } from '../../provider.table-config';

/* ===== Helper: build default columns khi cần merge cột mới ===== */
function buildDefaultColumns(groups: ColumnGroup[]): TableConfigColumn[] {
  const gSorted = [...groups].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.id - b.id);
  let order = 0;
  const out: TableConfigColumn[] = [];

  for (const g of gSorted) {
    const cols = [...(g.columns ?? [])].sort(
      (a, b) => (a.defaultOrder ?? 0) - (b.defaultOrder ?? 0) || a.id - b.id
    );
    for (const c of cols) {
      if (c.defaultVisible) {
        out.push({
          columnId: c.id,
          selected: !!(c.defaultVisible || c.defaultFetch),
          visible: !!c.defaultVisible,
          orderIndex: order++,
        });
      }
    }
  }
  return out;
}

/* ===== Helper: merge draft từ activeConfig + thêm cột mới nếu metadata có mà config chưa có ===== */
function mergeDraft(active: TableConfig | null, groups: ColumnGroup[]): TableConfigColumn[] {
  if (!active) return [];
  const base = [...(active.columns ?? [])].sort((a, b) => a.orderIndex - b.orderIndex);
  const baseIdSet = new Set(base.map(x => x.columnId));

  // thêm cột mới (nếu có) vào cuối theo default
  const defaults = buildDefaultColumns(groups);
  const toAppend = defaults.filter(d => !baseIdSet.has(d.columnId));
  if (toAppend.length === 0) return base;

  const start = base.length ? Math.max(...base.map(x => x.orderIndex)) + 1 : 0;
  toAppend.forEach((d, i) => (d.orderIndex = start + i));
  return [...base, ...toAppend];
}

/* ===== Helper: so sánh dirty (chỉ các field quan trọng) ===== */
function simplify(arr: TableConfigColumn[]) {
  return [...arr]
    .sort((a, b) => a.orderIndex - b.orderIndex || a.columnId - b.columnId)
    .map(x => ({
      columnId: x.columnId,
      selected: !!x.selected,
      visible: !!x.visible,
      orderIndex: x.orderIndex,
    }));
}

export default function ColumnPickerModalSimple() {
  const { configs, groups, activeConfig, setActiveConfigId, refetchConfigs } = useAdChannelsTableConfig();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);

  // ===== DRAFT state để sửa =====
  const [draft, setDraft] = useState<TableConfigColumn[]>([]);
  // Sync draft mỗi khi đổi activeConfig hoặc metadata groups
  useEffect(() => {
    setDraft(mergeDraft(activeConfig ?? null, groups));
  }, [activeConfig, groups]);

  // Set tick theo draft.visible (nếu muốn theo selected, đổi ở đây)
  const visibleIdSet = useMemo(() => new Set(draft.filter(d => d.visible).map(d => d.columnId)), [draft]);

  // Toggle một cột (visible)
  const toggleVisible = (columnId: number) => {
    setDraft(prev => {
      const next = [...prev];
      const idx = next.findIndex(x => x.columnId === columnId);

      if (idx >= 0) {
        // đã có trong draft -> đảo trạng thái
        next[idx] = { ...next[idx], visible: !next[idx].visible };
        return next;
      }

      // chưa có trong draft -> CHÈN MỚI
      const meta = colMetaById.get(columnId);
      if (!meta) return next; // safety

      const lastOrder =
        next.length ? Math.max(...next.map(x => x.orderIndex ?? 0)) : -1;

      next.push({
        columnId,
        // khi người dùng tick thêm 1 cột, thường nên vừa hiển thị vừa fetch
        visible: true,
        selected: true,
        orderIndex: lastOrder + 1,
      });
      return next;
    });
  };

  const colMetaById = useMemo(() => {
    const m = new Map<number, ColumnDef>();
    groups.forEach(g => (g.columns ?? []).forEach(c => m.set(c.id, c)));
    return m;
  }, [groups]);

  // isDirty?
  const isDirty = useMemo(() => {
    const a = simplify(draft);
    const b = simplify(activeConfig?.columns ?? []);
    return JSON.stringify(a) !== JSON.stringify(b);
  }, [draft, activeConfig]);

  // Áp dụng thay đổi -> update config
  const [saving, setSaving] = useState(false);
  const applyChanges = async () => {
    if (!activeConfig || !isDirty || saving) return;
    setSaving(true);
    try {
      await updateTableConfig(activeConfig.id, {
        name: activeConfig.name,
        scope: activeConfig.scope,
        ...(activeConfig.ownerId != null ? { ownerId: activeConfig.ownerId } : {}),
        columns: draft,
      });
      await refetchConfigs();
    } finally {
      setSaving(false);
    }
  };

  // Khôi phục draft về config hiện tại
  const resetChanges = () => setDraft(mergeDraft(activeConfig ?? null, groups));

  // Tạo nhanh một config mặc định từ metadata
  const createQuick = async () => {
    if (!groups.length || creating) return;
    setCreating(true);
    try {
      const payload: UpsertTableConfigDto = {
        name: name.trim() || `Config ${new Date().toLocaleString()}`,
        scope: TableConfigScope.USER,
        columns: buildDefaultColumns(groups),
      };
      const created = await createTableConfig(payload);

      // tải lại danh sách configs và chọn config mới
      await refetchConfigs();
      setActiveConfigId(created.id);
    } finally {
      setName('');
      setCreating(false);
    }
  };

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null); // loading theo item

  const startRename = (cfg: TableConfig) => {
    setEditingId(cfg.id);
    setEditValue(cfg.name);
  };
  const cancelRename = () => {
    setEditingId(null);
    setEditValue('');
  };

  const submitRename = async (cfg: TableConfig) => {
    if (!editValue.trim()) return;
    setBusyId(cfg.id);
    try {
      // dùng columns hiện có của cfg; nếu đang active & muốn giữ draft, thay cfg.columns = draft
      const columns: TableConfigColumn[] =
        cfg.id === activeConfig?.id ? (activeConfig.columns ?? []) : (cfg.columns ?? []);
      await updateTableConfig(cfg.id, {
        name: editValue.trim(),
        scope: cfg.scope,
        ...(cfg.ownerId != null ? { ownerId: cfg.ownerId } : {}),
        columns,
      });
      await refetchConfigs();
      setActiveConfigId(cfg.id);
      cancelRename();
    } finally {
      setBusyId(null);
    }
  };

  const removeConfig = async (cfg: TableConfig) => {
    if (!confirm(`Xoá cấu hình "${cfg.name}"?`)) return;
    setBusyId(cfg.id);
    try {
      await deleteTableConfig(cfg.id);
      await refetchConfigs();
      // provider sẽ tự chọn item phù hợp; nếu muốn force:
      // setActiveConfigId(newId);
    } finally {
      setBusyId(null);
      if (editingId === cfg.id) cancelRename();
    }
  };

  // Tìm kiếm
  const [q, setQ] = useState('');
  const groupsFiltered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return groups;
    return groups.map(g => ({
      ...g,
      columns: (g.columns ?? []).filter(c =>
        c.label.toLowerCase().includes(term) || c.key.toLowerCase().includes(term)
      ),
    }));
  }, [groups, q]);

  return (
    <div>
      <button
        onClick={() => setOpen(true)}
        className={clsx('inline-flex items-center gap-2 rounded border border-line bg-white px-3 py-2 text-sm hover:bg-gray-50')}
      >
        <Settings2 size={18} />
        Tùy chỉnh cột
      </button>

      <Modal isOpen={open} onClose={() => setOpen(false)}>
        <div className="min-w-[75vw]">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-base font-semibold text-slate-800">Tùy chỉnh cột</h2>
          </div>

          <div className="grid max-h-[75vh] grid-cols-[24%_56%_20%] overflow-hidden">
            {/* LEFT: danh sách config + tạo nhanh + rename/delete */}
            <div className="border-r border-line bg-slate-50 p-4">
              <div className="mb-2 font-semibold">Cấu hình đã lưu</div>

              <div className="mb-3 flex gap-2">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Tên cấu hình…"
                  className="flex-1 rounded-md border border-line px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={createQuick}
                  disabled={creating || !groups.length}
                  className="rounded-md border border-line px-2 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-60"
                >
                  {creating ? 'Đang lưu…' : 'Lưu nhanh'}
                </button>
              </div>

              <div className="space-y-1">
                {configs.length === 0 && <div className="text-xs text-gray-500">Chưa có cấu hình nào.</div>}
                {configs.map((c) => {
                  const isActive = c.id === activeConfig?.id;
                  const isEditing = editingId === c.id;
                  return (
                    <div key={c.id} className={clsx(
                      "w-full rounded px-2.5 py-2.5",
                      isActive ? 'bg-primary-bg' : 'bg-transparent'
                    )}>
                      {/* row */}
                      {!isEditing ? (
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => setActiveConfigId(c.id)}
                            className={clsx(
                              'flex-1 truncate text-left text-[0.9rem]',
                              isActive ? 'text-primary font-medium' : 'text-gray-800 hover:text-primary'
                            )}
                            title={c.name}
                          >
                            {c.name}
                          </button>
                          <button
                            onClick={() => startRename(c)}
                            className="text-xs"
                            disabled={busyId === c.id}
                          >
                            <PenLine size={15} />
                          </button>
                          <button
                            onClick={() => removeConfig(c)}
                            className="text-xs text-red-600 border-red-200"
                            disabled={busyId === c.id}
                          >
                            <Trash size={15} />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <input
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            className="flex-1 rounded border border-black !outline-none px-2 py-1 text-sm"
                            autoFocus
                          />
                          <button
                            onClick={() => submitRename(c)}
                            disabled={!editValue.trim() || busyId === c.id}
                            className="text-xs"
                          >
                            <Save size={15} />
                          </button>
                          <button
                            onClick={cancelRename}
                            className="text-xs"
                          >
                            <X size={15} />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* CENTER: checkbox theo draft */}
            <div className="h-full max-h-[75vh] overflow-auto custom-scrollbar p-4">
              <div className="mb-3">
                <SearchInput onChange={(v) => setQ(v)} placeholder="Tìm kiếm cột..." className="shadow-none" />
              </div>
              <div className="flex flex-col gap-3">
                {groupsFiltered.map((group) => {
                  const hasColumns = !!group.columns?.length;
                  return (
                    <section key={group.id} className="rounded border border-line">
                      <div className={clsx('flex items-center justify-between px-3 py-3', hasColumns && 'border-b border-line')}>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm leading-none font-semibold text-slate-800">{group.name}</h3>
                          <span className="text-xs text-slate-400 leading-none">({group.columns?.length || 0})</span>
                        </div>
                      </div>
                      {hasColumns && (
                        <div className="grid grid-cols-2 overflow-auto px-2 py-2 gap-1">
                          {group.columns!.map((c) => {
                            const checked = visibleIdSet.has(c.id);
                            return (
                              <label key={c.id} className="flex select-none items-center gap-2 rounded px-2 py-1.5 hover:bg-gray-50">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleVisible(c.id)}
                                  className="h-4 w-4 cursor-pointer rounded border-line text-blue-600 focus:ring-blue-500"
                                />
                                <span className="text-sm text-gray-800">{c.label}</span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            </div>

            {/* RIGHT: áp dụng thay đổi */}
            <div className="border-l border-line bg-slate-50 p-4">
              <div className="grid grid-cols-2 gap-2" />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-line px-4 py-3">
            <button
              onClick={applyChanges}
              disabled={!isDirty || saving || !activeConfig}
              className={clsx(
                'rounded border border-line px-3 py-1.5 text-sm',
                (!isDirty || saving || !activeConfig) ? 'opacity-60 cursor-not-allowed' : 'hover:bg-gray-100'
              )}
            >
              {saving ? 'Đang lưu…' : 'Áp dụng'}
            </button>
            <button
              onClick={resetChanges}
              disabled={!isDirty}
              className={clsx(
                'rounded border border-line px-3 py-1.5 text-sm',
                !isDirty ? 'opacity-60 cursor-not-allowed' : 'hover:bg-gray-100'
              )}
            >
              Khôi phục
            </button>
            <button onClick={() => setOpen(false)} className="rounded-md border border-line px-3 py-1.5 text-sm hover:bg-gray-50">
              Đóng
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
