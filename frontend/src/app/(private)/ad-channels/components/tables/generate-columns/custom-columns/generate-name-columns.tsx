import type { ColumnDef as TColumnDef } from "@tanstack/react-table"
import type { BaseRow } from "../generate-columns"

/** cột NAME mặc định (luôn có) */
export function makeNameColumn<T extends BaseRow>(
  onNameClick?: (row: T) => void,
  onView?: (row: T) => void,
  onEdit?: (row: T) => void,
  nameHeader?: string,
): TColumnDef<T> {
  return {
    id: "name",
    header: nameHeader,
    accessorKey: "name",
    size: 360,
    minSize: 360,
    cell: ({ row, getValue }) => {
      return (
        <div className="flex items-center gap-4 w-full pr-4 group">
          <div className="flex flex-col w-full">
            <button
              type="button"
              tabIndex={-1}
              onClick={() => onNameClick?.(row.original)}
              className="mb-1.5 cursor-pointer text-left truncate overflow-hidden w-full font-semibold hover:underline"
            >
              {String(getValue() ?? "-")}
            </button>
            <div className="flex items-center gap-3">
              <span className="leading-none text-[0.8rem] text-slate-500 font-semibold">
                ID: {row.original.id}
              </span>
              {!!onView && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => onView?.(row.original)}
                  className="opacity-100 group-hover:opacity-100 transition-all outline-none leading-none text-[0.8rem] hover:underline font-semibold"
                >
                  Xem biểu đồ
                </button>
              )}
              {!!onEdit && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => onEdit?.(row.original)}
                  className="opacity-100 group-hover:opacity-100 transition-all outline-none leading-none text-[0.8rem] hover:underline font-semibold"
                >
                  Chỉnh sửa
                </button>
              )}
            </div>
          </div>
        </div>
      )
    },
  }
}
