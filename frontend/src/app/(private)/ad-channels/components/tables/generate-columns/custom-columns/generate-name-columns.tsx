import type { ColumnDef as TColumnDef } from '@tanstack/react-table'
import { BaseRow } from '../generate-columns'

/** cột NAME mặc định (luôn có) */
export function makeNameColumn<T extends BaseRow>(
  onNameClick?: (row: T) => void,
  nameHeader?: string,
): TColumnDef<T> {
  return {
    id: 'name',
    header: nameHeader,
    accessorKey: 'name',
    size: 360,
    minSize: 360,
    cell: ({ row, getValue }) => {
      return (
        <div className="flex items-center gap-4 w-full pr-4">
          <div className="flex flex-col w-full">
            <button
              onClick={() => onNameClick?.(row.original)}
              className="mb-1.5 cursor-pointer text-left truncate overflow-hidden w-full font-semibold text-gray-900 hover:underline"
              title="Open"
            >
              {String(getValue() ?? '-')}
            </button>
            <span className="text-xs text-gray-500">ID: {row.original.id}</span>
          </div>
        </div>
      )
    },
  }
}
