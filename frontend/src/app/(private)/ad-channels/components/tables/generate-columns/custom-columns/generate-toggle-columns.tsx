import type { ColumnDef as TColumnDef } from "@tanstack/react-table"
import clsx from "clsx"
import type { BaseRow } from "../generate-columns"

/** cột TOGGLE mặc định (luôn có) */
export function makeToggleColumn<T extends BaseRow>(
  onToggleStatus?: (row: T) => void,
): TColumnDef<T> {
  return {
    id: "__toggle__",
    header: "",
    size: 65,
    minSize: 65,
    maxSize: 65,
    enableSorting: false,
    meta: { className: "flex items-center justify-center" },
    cell: ({ row }) => {
      const isChecked = row.original.status === "ACTIVE"
      return (
        <label className="relative inline-flex justify-center items-center cursor-pointer">
          <input
            type="checkbox"
            checked={isChecked}
            onChange={() => onToggleStatus?.(row.original)}
            className="sr-only peer"
          />
          <div
            className={clsx(
              "w-9 h-5 bg-gray-300 rounded-full peer",
              "peer-checked:bg-primary transition-colors duration-300",
              "peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary/50",
            )}
          />
          <div className="absolute left-0.5 top-0.5 bg-white w-4 h-4 rounded-full transition-all duration-300 peer-checked:translate-x-4 shadow" />
        </label>
      )
    },
  }
}
