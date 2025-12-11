import { OUTCOME_LABELS, type CampaignObjective } from "@/features/facebook/types"
import type { ColumnDef } from "@/features/table-config/types"
import type { ColumnDef as TColumnDef } from "@tanstack/react-table"
import type { WithInsights } from "../generate-columns"

// Render cột mục tiêu
export const makeObjectiveColumn = <T extends WithInsights>(meta: ColumnDef): TColumnDef<T> => {
  const key = meta.key
  return {
    id: key,
    header: meta.label,
    accessorKey: key,
    size: meta.defaultWidth,
    minSize: meta.defaultWidth,
    maxSize: meta.defaultWidth + 200,
    cell: ({ row }) => {
      const data: CampaignObjective = (row.original as any)?.objective
      if (!data) return "-"
      return OUTCOME_LABELS[data]
    },
  }
}
