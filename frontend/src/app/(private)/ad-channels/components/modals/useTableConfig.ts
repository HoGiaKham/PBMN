"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getAllTableConfigs, getColumnGroupsWithColumns } from "@/features/table-config/services/table-config-service";
import { ColumnDef, ColumnGroup, TableConfig } from "@/features/table-config/types";

export type ColumnForRender = ColumnDef & {
  orderIndex: number;
  visible: boolean;
  selected: boolean;
  width?: number;
  pinned?: boolean;
};

export type UseTableConfigOptions = {
  /** Tùy chọn: ép dùng config có id này nếu tồn tại */
  initialActiveId?: number;
};

export type UseTableConfigReturn = {
  loading: boolean;
  error: string | null;
  groups: ColumnGroup[];
  configs: TableConfig[];
  activeConfig: TableConfig | null;
  visibleColumns: ColumnForRender[];
  selectedColumns: ColumnForRender[];
  setActiveConfigId: (id: number) => void;
  refetchConfigs: () => Promise<void>;
};

export function useTableConfig(opts: UseTableConfigOptions = {}): UseTableConfigReturn {
  const { initialActiveId = null as number | null } = opts;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [groups, setGroups] = useState<ColumnGroup[]>([]);
  const [configs, setConfigs] = useState<TableConfig[]>([]);
  const [activeId, setActiveId] = useState<number | null>(initialActiveId);

  // fetch metadata + tất cả configs
  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const [g, cs] = await Promise.all([getColumnGroupsWithColumns(), getAllTableConfigs()]);
        if (!mounted) return;

        setGroups(g);
        setConfigs(cs);

        // chọn config:
        // 1) nếu có initialActiveId và tồn tại -> chọn nó
        // 2) nếu có config có field selected === true -> chọn nó
        // 3) fallback: chọn config đầu tiên
        let chosen: number | null = null;
        if (initialActiveId && cs.some((c) => c.id === initialActiveId)) {
          chosen = initialActiveId;
        } else {
          const preSel = cs.find((c: any) => (c as any).selected === true);
          chosen = preSel?.id ?? cs[0]?.id ?? null;
        }
        setActiveId(chosen);
      } catch (e: any) {
        if (!mounted) return;
        setError(e?.message ?? "Không thể tải cấu hình bảng");
      } finally {
        if (!mounted) return;
        setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [initialActiveId]);

  const activeConfig = useMemo(
    () => configs.find((c) => c.id === activeId) ?? null,
    [configs, activeId]
  );

  // map columnId -> ColumnDef để merge nhanh
  const colMap = useMemo(() => {
    const m = new Map<number, ColumnDef>();
    groups.forEach((g) => (g.columns ?? []).forEach((c) => m.set(c.id, c)));
    return m;
  }, [groups]);

  // merge metadata + config thành mảng dùng render
  const merged = useMemo<ColumnForRender[]>(() => {
    if (!activeConfig) return [];
    const arr = (activeConfig.columns ?? [])
      .map((cfg) => {
        const meta = colMap.get(cfg.columnId);
        if (!meta) return null;
        return {
          ...meta,
          orderIndex: cfg.orderIndex,
          visible: cfg.visible,
          selected: cfg.selected,
        } as ColumnForRender;
      })
      .filter(Boolean) as ColumnForRender[];
    return arr.sort((a, b) => a.orderIndex - b.orderIndex);
  }, [activeConfig, colMap]);

  const refetchConfigs = useCallback(async () => {
    try {
      const cs = await getAllTableConfigs();
      setConfigs(cs);
      // nếu config hiện tại không còn, chọn lại item đầu
      setActiveId((prev) => (cs.some((c) => c.id === prev) ? prev : cs[0]?.id ?? null));
    } catch (e) {
      console.error("refetchConfigs:", e);
    }
  }, []);

  return {
    loading,
    error,
    groups,
    configs,
    activeConfig,
    visibleColumns: merged.filter((c) => c.visible),
    selectedColumns: merged.filter((c) => c.selected),
    setActiveConfigId: (id: number) => setActiveId(id),
    refetchConfigs,
  };
}
