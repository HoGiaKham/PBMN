import type { FacebookAd, FacebookAdset, FacebookCampaign } from "@/features/facebook/types"
import type { TableConfigWithColumnMetas } from "@/features/table-config/types"
import { ColumnFormatEnum, type ColumnDef as ColumnDefType } from "@/features/table-config/types"
import { formatDate, formatCurrency, formatNumber } from "@/lib/server"
import type { ColumnDef as TColumnDef } from "@tanstack/react-table"
import { INSIGHT_COLUMN_BUILDERS } from "./custom-columns/generate-insight-columns"
import { makeNameColumn } from "./custom-columns/generate-name-columns"
import { makeToggleColumn } from "./custom-columns/generate-toggle-columns"
import {
  CUSTOM_COLUMN_BUILDERS_BASE,
  CUSTOM_COLUMN_BUILDERS_INSIGHT,
} from "./generate-custom-columns"

export type WithInsights = {
  insights?: { data?: Array<Record<string, any>> }
}

export type BaseRow = WithInsights & {
  id?: string
  name?: string
  status?: string
  effective_status?: string
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export type ColMeta<T extends object = any> = {
  /** className cho cell; có thể là string hoặc function theo row/cell/value */
  className?: string
}

/** cột generic cho các key chưa có custom cell */
function makeGenericColumn<T extends BaseRow>(meta: ColumnDefType): TColumnDef<T> {
  const { key, format } = meta
  // const isMoney = /(budget|spend|cpm|cpp|cpc|cost|amount)/i.test(key);
  // const isDate = /(time|date)/i.test(key);

  // custom builder theo key (đã là generic trong file generate-custom-columns)
  const builder = CUSTOM_COLUMN_BUILDERS_INSIGHT[
    key as keyof typeof CUSTOM_COLUMN_BUILDERS_INSIGHT
  ] as (<U extends WithInsights>(m: ColumnDefType) => TColumnDef<U>) | undefined
  if (builder) return builder<T>(meta)

  // custom builder theo key (đã là generic trong file generate-custom-columns)
  const baseBuilder = CUSTOM_COLUMN_BUILDERS_BASE[
    key as keyof typeof CUSTOM_COLUMN_BUILDERS_BASE
  ] as (<U extends BaseRow>(m: ColumnDefType) => TColumnDef<U>) | undefined
  if (baseBuilder) return baseBuilder<T>(meta)

  // insight builder theo source (đã là generic trong file generate-insight-columns)
  const source = meta.sources?.find((s) => s in INSIGHT_COLUMN_BUILDERS) as
    | keyof typeof INSIGHT_COLUMN_BUILDERS
    | undefined

  if (source) {
    const insightBuilder = INSIGHT_COLUMN_BUILDERS[source] as
      | (<U extends BaseRow>(m: ColumnDefType) => TColumnDef<U>)
      | undefined

    if (insightBuilder) return insightBuilder<T>(meta)
  }

  // fallback mặc định
  return {
    id: key,
    header: meta.label,
    accessorKey: key,
    size: meta.defaultWidth,
    minSize: meta.defaultWidth,
    maxSize: meta.defaultWidth + 200,
    cell: (c) => {
      const v = c.getValue()
      if (v == null) return "-"
      if (format === ColumnFormatEnum.MONEY) return formatCurrency(String(v))
      if (format === ColumnFormatEnum.NUMBER) return formatNumber(String(v))
      if (format === ColumnFormatEnum.DATE) return formatDate(String(v))
      return String(v)
    },
  }
}

type MakeColumnsArgs<T extends BaseRow> = {
  activeConfig: TableConfigWithColumnMetas | null
  onNameClick?: (row: T) => void
  onView?: (row: T) => void
  onEdit?: (row: T) => void
  onToggleStatus?: (row: T) => void
  nameHeader?: string
}

export function makeColumns<T extends BaseRow>({
  activeConfig,
  onNameClick,
  onView,
  onEdit,
  onToggleStatus,
  nameHeader,
}: MakeColumnsArgs<T>): TColumnDef<T>[] {
  const cols: TColumnDef<T>[] = []

  cols.push(makeToggleColumn<T>(onToggleStatus))
  cols.push(makeNameColumn<T>(onNameClick, onView, onEdit, nameHeader))

  if (!activeConfig?.columns?.length) return cols

  const metas: ColumnDefType[] = (activeConfig as any).columnMetas ?? []
  const metaById = new Map<string, ColumnDefType>(metas.map((m) => [m.id, m]))

  // sort theo orderIndex và bỏ trùng key đã add
  const seen = new Set<string>(["__toggle__", "name"])
  const selected = [...activeConfig.columns].sort((a, b) => a.orderIndex - b.orderIndex)

  for (const c of selected) {
    const meta = metaById.get(c.columnId)
    if (!meta) continue
    const key = meta.key
    if (!key || seen.has(key) || key === "name") continue
    seen.add(key)
    cols.push(makeGenericColumn<T>(meta))
  }

  return cols
}

// Nếu muốn dùng nhanh cho 2 kiểu có sẵn:
export const makeColumnsForCampaign = (args: MakeColumnsArgs<FacebookCampaign>) =>
  makeColumns<FacebookCampaign>({ ...args, nameHeader: "Chiến dịch" })

export const makeColumnsForAdset = (args: MakeColumnsArgs<FacebookAdset>) =>
  makeColumns<FacebookAdset>({ ...args, nameHeader: "Nhóm quảng cáo" })

export const makeColumnsForAd = (args: MakeColumnsArgs<FacebookAd>) =>
  makeColumns<FacebookAd>({ ...args, nameHeader: "Quảng cáo" })
