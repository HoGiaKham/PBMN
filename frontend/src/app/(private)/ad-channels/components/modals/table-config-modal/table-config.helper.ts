import type { TableConfigColumn } from "@/features/table-config/types"

/* so sánh dirty (giữ nguyên) */
export function simplify(arr: TableConfigColumn[]) {
  return [...arr]
    .sort((a, b) => {
      const orderDiff = a.orderIndex - b.orderIndex
      if (orderDiff !== 0) return orderDiff
      return a.columnId.localeCompare(b.columnId)
    })
    .map((x) => ({
      columnId: x.columnId,
      orderIndex: x.orderIndex,
    }))
}
