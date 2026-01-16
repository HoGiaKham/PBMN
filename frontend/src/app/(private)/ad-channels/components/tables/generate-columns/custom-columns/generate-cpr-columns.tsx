import type { ColumnDef } from "@/features/table-config/types"
import { formatCurrency } from "@/lib/server"
import type { ColumnDef as TColumnDef } from "@tanstack/react-table"
import type { WithInsights } from "../generate-columns"

/** cột NAME mặc định (luôn có) */
export const makeCostPerResultColumn = <T extends WithInsights>(meta: ColumnDef): TColumnDef<T> => {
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
      const v = data[key]?.[0]?.values?.[0]?.value
      if (v == null) return "-"
      return formatCurrency(String(v))
    },
  }
}
