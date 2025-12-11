import type { ColumnDef as TColumnDef } from "@tanstack/react-table"
import type { BaseRow } from "../generate-columns"

function mapEffectiveToUi(eff?: string) {
  switch (eff) {
    case "ACTIVE":
      return { text: "Đang hoạt động", dot: "bg-green-800" }
    case "PAUSED":
      return { text: "Đang tắt", dot: "bg-gray-300" }
    case "CAMPAIGN_PAUSED":
      return { text: "Chiến dịch: Tắt", dot: "bg-gray-300" }
    case "ARCHIVED":
      return { text: "Đã lưu trữ", dot: "bg-gray-300" }
    case "DELETED":
      return { text: "Đã xoá", dot: "bg-gray-300" }
    case "IN_PROCESS":
      return { text: "Đang xử lý", dot: "bg-amber-500" }
    case "WITH_ISSUES":
      return { text: "Có vấn đề", dot: "bg-red-500" }
    default: {
      return { text: "-", dot: "bg-gray-300" }
    }
  }
}

export function makeEffectiveStatusColumn<T extends BaseRow>(): TColumnDef<T> {
  return {
    id: "effective_status",
    header: "Phân phối",
    accessorKey: "effective_status",
    size: 200,
    minSize: 160,
    maxSize: 260,
    enableSorting: true,
    cell: ({ row }) => {
      const r = row.original as BaseRow

      const selfEff = r.effective_status

      // Mặc định: theo effective_status của chính row
      const ui = mapEffectiveToUi(selfEff)
      return (
        <div className="flex items-center gap-2">
          <span className={`inline-block h-2 w-2 rounded-full ${ui.dot}`} />
          <span className="text-sm">{ui.text}</span>
        </div>
      )
    },
  }
}
