"use client"
import {
  getAllTableConfigs,
  getColumnGroupsWithColumns,
} from "@/features/table-config/services/table-config-service"
import {
  DataSourceEnum,
  TableConfigSourceEnum,
  type ColumnDef,
  type ColumnGroup,
  type TableConfig,
} from "@/features/table-config/types"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useAdChannels } from "../../../provider.ad-channels"

export type ColumnForRender = ColumnDef & {
  orderIndex: number
  // giữ tương thích nếu bạn còn dùng ở nơi khác:
  visible?: boolean
  selected?: boolean
  width?: number
  pinned?: boolean
}

export type UseTableConfigOptions = {
  /** Tùy chọn: ép dùng config có id này nếu tồn tại */
  initialActiveId?: string | null
  /** Bật fetch (lazy). Chỉ fetch lần đầu khi chuyển true. */
  enabled?: boolean
}

export type UseTableConfigReturn = {
  loading: boolean
  error: string | null
  groups: ColumnGroup[]
  configs: TableConfig[]
  activeConfig: TableConfig | null
  visibleColumns: ColumnForRender[]
  selectedColumns: ColumnForRender[]
  setActiveConfigId: (id: string) => void
  /** Tự refetch thủ công (không phụ thuộc enabled/hasFetched) */
  refetchConfigs: () => Promise<void>
}

export function useTableConfig(opts: UseTableConfigOptions = {}): UseTableConfigReturn {
  const { initialActiveId = null, enabled = true } = opts
  const { selectedTab } = useAdChannels()

  const [loading, setLoading] = useState(false) // mặc định không loading cho đến khi enabled
  const [error, setError] = useState<string | null>(null)
  const [groups, setGroups] = useState<ColumnGroup[]>([])
  const [configs, setConfigs] = useState<TableConfig[]>([])
  const [activeId, setActiveId] = useState<string | null>(initialActiveId)

  const doFetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const toDataSource = (src: TableConfigSourceEnum): DataSourceEnum => {
        switch (src) {
          case TableConfigSourceEnum.CAMPAIGNS:
            return DataSourceEnum.CAMPAIGNS
          case TableConfigSourceEnum.ADSETS:
            return DataSourceEnum.ADSETS
          case TableConfigSourceEnum.ADS:
            return DataSourceEnum.ADS
          default:
            throw new Error(`Unsupported TableConfigSource: ${src}`)
        }
      }

      const [g, cs] = await Promise.all([
        getColumnGroupsWithColumns({
          withColumns: true,
          enable: true,
          sources: [toDataSource(selectedTab), DataSourceEnum.INSIGHTS],
        }),
        getAllTableConfigs({ source: selectedTab }),
      ])
      setGroups(g)
      setConfigs(cs)

      // chọn config:
      // 1) nếu có initialActiveId và tồn tại -> chọn nó
      // 2) nếu có config có field selected === true -> chọn nó
      // 3) fallback: chọn config đầu tiên
      let chosen: string | null = null
      if (initialActiveId && cs.some((c) => c.id === initialActiveId)) {
        chosen = initialActiveId
      } else {
        const preSel = cs.find((c: any) => (c as any).selected === true)
        chosen = preSel?.id ?? cs[0]?.id ?? null
      }
      setActiveId(chosen)
    } catch (e: any) {
      setError(e?.message ?? "Không thể tải cấu hình bảng")
    } finally {
      setLoading(false)
    }
  }, [initialActiveId, selectedTab])

  // chỉ fetch khi enabled=true LẦN ĐẦU
  useEffect(() => {
    if (!enabled) return
    void doFetch()
  }, [enabled, doFetch])

  const activeConfig = useMemo(
    () => configs.find((c) => c.id === activeId) ?? null,
    [configs, activeId],
  )

  // map columnId -> ColumnDef để merge nhanh
  const colMap = useMemo(() => {
    const m = new Map<string, ColumnDef>()
    groups.forEach((g) => (g.columns ?? []).forEach((c) => m.set(c.id, c)))
    return m
  }, [groups])

  // merge metadata + config thành mảng dùng render
  const merged = useMemo<ColumnForRender[]>(() => {
    if (!activeConfig) return []
    const arr = (activeConfig.columns ?? [])
      .map((cfg) => {
        const meta = colMap.get(cfg.columnId)
        if (!meta) return null
        return {
          ...meta,
          orderIndex: cfg.orderIndex,
          // visible/selected có thể đã bỏ trong model mới; để optional cho tương thích
          visible: (cfg as any).visible,
          selected: (cfg as any).selected,
        } as ColumnForRender
      })
      .filter(Boolean) as ColumnForRender[]
    return arr.sort((a, b) => a.orderIndex - b.orderIndex)
  }, [activeConfig, colMap])

  const refetchConfigs = useCallback(async () => {
    try {
      setLoading(true)
      const cs = await getAllTableConfigs({ source: selectedTab })
      setConfigs(cs)
      setActiveId((prev) => {
        if (prev && cs.some((c) => c.id === prev)) {
          return prev
        }
        return cs[0]?.id ?? null
      })
    } catch (e) {
      console.error("refetchConfigs:", e)
    } finally {
      setLoading(false)
    }
  }, [selectedTab])

  return {
    loading,
    error,
    groups,
    configs,
    activeConfig,
    visibleColumns: merged.filter((c) => c.visible),
    selectedColumns: merged.filter((c) => c.selected),
    setActiveConfigId: (id: string) => setActiveId(id),
    refetchConfigs,
  }
}
