"use client"

import TableLoadingOverlay from "@/components/common/overlay/TableLoadingOverlay"
import Modal from "@/components/common/modal/Modal"
import SearchInput from "@/components/common/input/SearchInput"
import { UpsertTableConfigDto } from "@/features/table-config/dto/upsert-table-config.dto"
import {
  createTableConfig,
  deleteTableConfig,
  updateTableConfig,
} from "@/features/table-config/services/table-config-service"
import {
  ColumnDef,
  TableConfig,
  TableConfigColumn,
  TableConfigScope,
} from "@/features/table-config/types"
import { useDelayedLoading } from "@/hooks/useDelayedLoading"
import {
  closestCenter,
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  UniqueIdentifier,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import { arrayMove, SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable"
import clsx from "clsx"
import { AlignJustify, Info, PenLine, Save, Settings2, Trash2, X } from "lucide-react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useAdChannels } from "../../../provider.ad-channels"
import SortableRow from "./SortableRow"
import { simplify } from "./table-config.helper"
import { useTableConfig } from "./useTableConfig"

export default function TableConfigModal() {
  const [open, setOpen] = useState(false)
  const { configs, groups, activeConfig, setActiveConfigId, refetchConfigs, loading, error } =
    useTableConfig({ enabled: open })

  const { selectedTab } = useAdChannels()

  const visibleLoading = useDelayedLoading(loading, 200)

  const [name, setName] = useState("")
  const [creating, setCreating] = useState(false)
  const [hasServerChanges, setHasServerChanges] = useState(false)

  // ===== DRAFT state để sửa =====
  const [draft, setDraft] = useState<TableConfigColumn[]>([])
  // Sync draft mỗi khi đổi activeConfig hoặc metadata groups
  useEffect(() => {
    setDraft(activeConfig?.columns || [])
  }, [activeConfig, groups])

  // Set tick theo draft.visible (nếu muốn theo selected, đổi ở đây)
  const visibleIdSet = useMemo(() => new Set(draft.map((d) => d.columnId)), [draft])

  // Toggle một cột (visible)
  const colMetaById = useMemo(() => {
    const m = new Map<number, ColumnDef>()
    groups.forEach((g) => (g.columns ?? []).forEach((c) => m.set(c.id, c)))
    return m
  }, [groups])

  const toggleVisible = (columnId: number) => {
    setDraft((prev) => {
      const next = [...prev]
      const idx = next.findIndex((x) => x.columnId === columnId)

      if (idx >= 0) {
        // đã có -> uncheck => xoá khỏi draft
        next.splice(idx, 1)
        return next
      }

      // chưa có -> check => chèn mới
      const meta = colMetaById.get(columnId)
      if (!meta) return next // safety

      const lastOrder = next.length ? Math.max(...next.map((x) => x.orderIndex ?? 0)) : -1
      next.push({
        columnId,
        orderIndex: lastOrder + 1,
      })
      return next
    })
  }

  // isDirty?
  const isDirty = useMemo(() => {
    const a = simplify(draft)
    const b = simplify(activeConfig?.columns ?? [])
    return JSON.stringify(a) !== JSON.stringify(b)
  }, [draft, activeConfig])

  // Áp dụng thay đổi -> update config
  const [saving, setSaving] = useState(false)
  const applyChanges = async () => {
    if (!activeConfig || !isDirty || saving) return
    setSaving(true)
    try {
      await updateTableConfig(activeConfig.id, {
        name: activeConfig.name,
        scope: activeConfig.scope,
        source: selectedTab,
        columns: draft,
      })
      await refetchConfigs()
      setHasServerChanges(true)
    } finally {
      setSaving(false)
    }
  }

  // Khôi phục draft về config hiện tại
  const resetChanges = () => setDraft(activeConfig?.columns || [])

  // Tạo nhanh một config mặc định từ metadata
  const createQuick = async () => {
    if (!groups.length || creating) return
    setCreating(true)
    try {
      const payload: UpsertTableConfigDto = {
        name: name.trim() || `Config ${new Date().toLocaleString()}`,
        scope: TableConfigScope.USER,
        source: selectedTab,
        columns: [],
      }
      const created = await createTableConfig(payload)

      // tải lại danh sách configs và chọn config mới
      await refetchConfigs()
      setActiveConfigId(created.id)
      setHasServerChanges(true)
    } finally {
      setName("")
      setCreating(false)
    }
  }

  const [editingId, setEditingId] = useState<number | null>(null)
  const [editValue, setEditValue] = useState("")
  const [busyId, setBusyId] = useState<number | null>(null) // loading theo item

  const startRename = (cfg: TableConfig) => {
    setEditingId(cfg.id)
    setEditValue(cfg.name)
  }
  const cancelRename = () => {
    setEditingId(null)
    setEditValue("")
  }

  const submitRename = async (cfg: TableConfig) => {
    if (!editValue.trim()) return
    setBusyId(cfg.id)
    try {
      // dùng columns hiện có của cfg nếu đang active & muốn giữ draft, thay cfg.columns = draft
      const columns: TableConfigColumn[] = cfg.id === activeConfig?.id ? draft : (cfg.columns ?? [])
      await updateTableConfig(cfg.id, {
        name: editValue.trim(),
        scope: cfg.scope,
        source: selectedTab,
        ownerId: cfg.ownerId,
        columns,
      })
      await refetchConfigs()
      setActiveConfigId(cfg.id)
      cancelRename()
      setHasServerChanges(true)
    } finally {
      setBusyId(null)
    }
  }

  const removeConfig = async (cfg: TableConfig) => {
    if (!confirm(`Xoá cấu hình "${cfg.name}"?`)) return
    setBusyId(cfg.id)
    try {
      await deleteTableConfig(cfg.id)
      await refetchConfigs()
      setHasServerChanges(true)
    } finally {
      setBusyId(null)
      if (editingId === cfg.id) cancelRename()
    }
  }

  const handleClose = useCallback(() => {
    setOpen(false)
    if (hasServerChanges) {
      // hiển thị sau khi modal đóng cho trải nghiệm mượt hơn
      setTimeout(() => {
        if (confirm("Bạn vừa thay đổi cấu hình cột. Tải lại trang để áp dụng hoàn toàn?")) {
          window.location.reload()
        }
      }, 0)
    }
  }, [hasServerChanges])

  const sortedDraft = useMemo(
    () => [...draft].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)),
    [draft],
  )

  // cần để hiển thị DragOverlay
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  )

  const handleDragStart = (e: DragStartEvent) => {
    setActiveId(e.active.id)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    setActiveId(null)
    if (!over || active.id === over.id) return

    // map id -> index theo sortedDraft
    const oldIndex = sortedDraft.findIndex((i) => i.columnId === active.id)
    const newIndex = sortedDraft.findIndex((i) => i.columnId === over.id)
    if (oldIndex < 0 || newIndex < 0) return

    const moved = arrayMove(sortedDraft, oldIndex, newIndex).map((item, idx) => ({
      ...item,
      orderIndex: idx,
    }))

    setDraft(moved)
  }

  // Tìm kiếm
  const [q, setQ] = useState("")
  const groupsFiltered = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (!term) return groups
    return groups.map((g) => ({
      ...g,
      columns: (g.columns ?? []).filter(
        (c) => c.label.toLowerCase().includes(term) || c.key.toLowerCase().includes(term),
      ),
    }))
  }, [groups, q])

  return (
    <div>
      <button
        onClick={() => setOpen(true)}
        className={clsx(
          "inline-flex items-center gap-2 rounded border border-line bg-white px-3 py-2 text-sm hover:bg-gray-50",
        )}
        disabled={loading}
        title={loading ? "Đang tải cấu hình…" : undefined}
      >
        <Settings2 size={18} />
        Tùy chỉnh cột
      </button>

      <Modal isOpen={open} onClose={handleClose}>
        <div className="min-w-[75vw] max-w-[75vw] relative">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-base font-semibold text-slate-800">Tùy chỉnh cột</h2>
          </div>

          <TableLoadingOverlay show={visibleLoading} />

          {error && !loading && (
            <div className="p-4 text-sm text-red-600">Không thể tải dữ liệu: {error}</div>
          )}

          {!error && (
            <div className="relative">
              <div className="grid grid-cols-[22%_56%_22%]">
                {/* LEFT: danh sách config + tạo nhanh + rename/delete */}
                <div className="border-r border-line bg-slate-50 p-4">
                  <div className="mb-2 font-semibold">
                    Cấu hình{" "}
                    {selectedTab === "campaigns"
                      ? "Chiến dịch"
                      : selectedTab === "adsets"
                        ? "Nhóm quảng cáo"
                        : "Quảng cáo"}
                  </div>

                  <div className="mb-3 flex gap-2">
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Tên cấu hình…"
                      className="flex-1 rounded border border-line px-2 py-1.5 text-sm !outline-none focus:ring-2 focus:ring-blue-800"
                    />
                    <button
                      onClick={createQuick}
                      disabled={creating || !groups.length}
                      className="rounded border border-line px-2 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-60"
                    >
                      {creating ? "Đang lưu…" : "Lưu nhanh"}
                    </button>
                  </div>

                  <div className="space-y-1">
                    {configs.length === 0 && (
                      <div className="text-xs text-gray-500">Chưa có cấu hình nào.</div>
                    )}
                    {configs.map((c) => {
                      const isActive = c.id === activeConfig?.id
                      const isEditing = editingId === c.id
                      return (
                        <div
                          key={c.id}
                          className={clsx(
                            "w-full rounded px-2.5 py-2.5",
                            isActive ? "bg-primary-bg" : "bg-transparent",
                          )}
                        >
                          {/* row */}
                          {!isEditing ? (
                            <div className="flex items-center gap-3">
                              <button
                                onClick={() => setActiveConfigId(c.id)}
                                className={clsx(
                                  "flex-1 truncate text-left text-[0.9rem]",
                                  isActive
                                    ? "text-primary font-medium"
                                    : "text-gray-800 hover:text-primary",
                                )}
                                title={c.name}
                              >
                                {c.name}
                              </button>
                              <button
                                type="button"
                                tabIndex={-1}
                                onClick={() => startRename(c)}
                                className={clsx(
                                  "text-xs text-slate-600 hover:text-slate-900 transition-colors",
                                  "disabled:opacity-0 disabled:pointer-events-none",
                                )}
                                disabled={busyId === c.id || c.scope === TableConfigScope.GLOBAL}
                                aria-label="Đổi tên"
                              >
                                <PenLine size={15} />
                              </button>
                              <button
                                type="button"
                                tabIndex={-1}
                                onClick={() => removeConfig(c)}
                                className={clsx(
                                  "text-xs text-red-600 hover:text-red-700 transition-colors",
                                  "disabled:opacity-0 disabled:pointer-events-none",
                                )}
                                disabled={busyId === c.id || c.scope === TableConfigScope.GLOBAL}
                                aria-label="Xoá"
                              >
                                <Trash2 size={15} />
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
                                aria-label="Lưu tên"
                              >
                                <Save size={15} />
                              </button>
                              <button onClick={cancelRename} className="text-xs" aria-label="Huỷ">
                                <X size={15} />
                              </button>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* CENTER: checkbox theo draft */}
                <div className="h-full max-h-[75vh] min-h-[75vh] overflow-auto custom-scrollbar p-4">
                  <div className="mb-3">
                    <SearchInput
                      onChange={(v) => setQ(v)}
                      placeholder="Tìm kiếm cột..."
                      className="shadow-none"
                    />
                  </div>
                  <div className="flex flex-col gap-3">
                    {groupsFiltered.map((group) => {
                      const hasColumns = !!group.columns?.length
                      return (
                        <section key={group.id} className="rounded border border-line">
                          <div
                            className={clsx(
                              "flex items-center justify-between px-3 py-3",
                              hasColumns && "border-b border-line",
                            )}
                          >
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm leading-none font-semibold text-slate-800">
                                {group.name}
                              </h3>
                              <span className="text-xs text-slate-400 leading-none">
                                ({group.columns?.length || 0})
                              </span>
                            </div>
                          </div>
                          {hasColumns && (
                            <div className="grid grid-cols-2 overflow-auto px-2 py-2 gap-1">
                              {group.columns!.map((c) => {
                                const checked = visibleIdSet.has(c.id)
                                return (
                                  <label
                                    key={c.id}
                                    className="flex select-none items-center gap-2 rounded px-2 py-1.5 hover:bg-gray-50"
                                    title={c.key}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => toggleVisible(c.id)}
                                      className="h-4 w-4 cursor-pointer rounded border-line text-blue-600 focus:ring-blue-500"
                                    />
                                    <p className="text-sm text-gray-800">{c.label}</p>
                                  </label>
                                )
                              })}
                            </div>
                          )}
                        </section>
                      )
                    })}
                  </div>
                </div>

                {/* RIGHT: thông tin chi tiết các cột được chọn (kéo-thả để sắp xếp) */}
                <div className="h-full max-h-[75vh] min-h-[75vh] border-l border-line bg-slate-50 p-4 overflow-y-auto custom-scrollbar">
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext
                      items={sortedDraft.map((x) => x.columnId)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="w-full flex flex-col gap-2">
                        {sortedDraft.map((f) => {
                          const meta = colMetaById.get(f.columnId)
                          if (!meta) return null
                          return (
                            <SortableRow
                              key={f.columnId}
                              id={f.columnId}
                              label={meta.label}
                              keyLabel={meta.key}
                            />
                          )
                        })}
                      </div>
                    </SortableContext>

                    {/* Overlay bay theo chuột */}
                    <DragOverlay>
                      {activeId != null
                        ? (() => {
                            const meta = colMetaById.get(Number(activeId.toString()))
                            if (!meta) return null
                            return (
                              <div className="w-[calc(100%-0px)] flex items-center gap-6 justify-between bg-white pl-3 p-2 rounded border border-blue-300 shadow">
                                <div className="flex items-center gap-3 flex-1 truncate">
                                  <AlignJustify size={18} />
                                  <p className="whitespace-nowrap truncate text-[0.8rem]">
                                    {meta.label}
                                  </p>
                                </div>
                                <Info size={14} className="min-w-[14px]" />
                              </div>
                            )
                          })()
                        : null}
                    </DragOverlay>
                  </DndContext>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-line px-4 py-3">
                <button
                  onClick={applyChanges}
                  disabled={!isDirty || saving || !activeConfig}
                  className={clsx(
                    "rounded border border-line px-3 py-1.5 text-sm",
                    !isDirty || saving || !activeConfig
                      ? "opacity-60 cursor-not-allowed"
                      : "hover:bg-gray-100",
                  )}
                >
                  {saving ? "Đang lưu…" : "Áp dụng"}
                </button>
                <button
                  onClick={resetChanges}
                  disabled={!isDirty}
                  className={clsx(
                    "rounded border border-line px-3 py-1.5 text-sm",
                    !isDirty ? "opacity-60 cursor-not-allowed" : "hover:bg-gray-100",
                  )}
                >
                  Khôi phục
                </button>
                <button
                  onClick={handleClose}
                  className="rounded-md border border-line px-3 py-1.5 text-sm hover:bg-gray-50"
                >
                  Đóng
                </button>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}
