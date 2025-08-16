import { TableConfigColumn } from "@/features/table-config/types";


/* so sánh dirty (giữ nguyên) */
export function simplify(arr: TableConfigColumn[]) {
  return [...arr]
    .sort((a, b) => a.orderIndex - b.orderIndex || a.columnId - b.columnId)
    .map((x) => ({
      columnId: x.columnId,
      orderIndex: x.orderIndex,
    }));
}
