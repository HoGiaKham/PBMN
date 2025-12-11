import type { ColumnDef as ColumnDefType } from "@/features/table-config/types"
import { formatCurrency } from "@/lib/server"
import type { ColumnDef as TColumnDef } from "@tanstack/react-table"
import { makeCostPerResultColumn } from "./custom-columns/generate-cpr-columns"
import { makeEffectiveStatusColumn } from "./custom-columns/generate-effective-status-columns"
import { makeObjectiveColumn } from "./custom-columns/generate-objective-columns"
import type { BaseRow, WithInsights } from "./generate-columns"

const makeDeepInsightColumn = <T extends WithInsights>(meta: ColumnDefType): TColumnDef<T> => {
  const key = meta.key
  return {
    id: key,
    header: meta.label,
    accessorKey: key,
    size: meta.defaultWidth + 50,
    minSize: meta.defaultWidth + 50,
    maxSize: meta.defaultWidth + 200,
    cell: ({ row }) => {
      const data = row.original.insights?.data?.[0] as any
      if (!data) return "-"
      const v = data[key]?.[0]?.value
      if (v == null) return "-"
      return formatCurrency(String(v))
    },
  }
}

/** Record builder generic theo T */
export const CUSTOM_COLUMN_BUILDERS_INSIGHT = {
  cost_per_outbound_click: makeDeepInsightColumn,
  cost_per_link_click: makeDeepInsightColumn,
  cost_per_unique_outbound_click: makeDeepInsightColumn,
  outbound_clicks_ctr: makeDeepInsightColumn,
  unique_outbound_clicks_ctr: makeDeepInsightColumn,
  results: makeDeepInsightColumn,
  cost_per_result: makeCostPerResultColumn,
  objective: makeObjectiveColumn,
} satisfies Record<string, <T extends WithInsights>(meta: ColumnDefType) => TColumnDef<T>>

export const CUSTOM_COLUMN_BUILDERS_BASE = {
  effective_status: makeEffectiveStatusColumn,
} satisfies Record<string, <T extends BaseRow>(meta: ColumnDefType) => TColumnDef<T>>
