import type { ColumnDef as TColumnDef } from "@tanstack/react-table"
import { BaseRow } from "../generate-columns"

/** cột NAME mặc định (luôn có) */
export function makeNameColumn<T extends BaseRow>(
  onNameClick?: (row: T) => void,
  onView?: (row: T) => void,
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
        <div className="flex items-center gap-4 w-full pr-4">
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
                  className="leading-none text-[0.8rem] hover:underline font-semibold"
                >
                  Xem thông tin
                </button>
              )}
            </div>
          </div>
        </div>
      )
    },
  }
}
