"use client"

import TableLoadingOverlay from "@/components/common/overlay/TableLoadingOverlay"
import { formatNumber } from "@/lib/server"
import clsx from "clsx"
import React, { memo, useEffect, useMemo, useState } from "react"
import DataTablePagination from "./DataTablePagination"

export type DataColumn<T> = {
  key: string
  field?: keyof T
  label: string
  render?: (value: any, row: T, rowIndex: number) => React.ReactNode
  className?: string
}

interface DataTableProps<T> {
  data: T[] // dữ liệu 1 trang (do server trả về)
  columns: DataColumn<T>[]
  loading: boolean

  // ---- server-side pagination ----
  page: number // trang hiện tại (1-based)
  limit: number // limit mỗi trang
  totalItems: number // tổng bản ghi toàn bộ
  onPageChange: (page: number) => void
}

function DataTableInner<T>({
  data,
  columns,
  loading,
  page,
  limit = 10,
  totalItems,
  onPageChange,
}: DataTableProps<T>) {
  const [showLoading, setShowLoading] = useState(false)

  useEffect(() => {
    let timeout: NodeJS.Timeout
    if (loading) setShowLoading(true)
    else timeout = setTimeout(() => setShowLoading(false), 1000)
    return () => clearTimeout(timeout)
  }, [loading])

  const pageCount = useMemo(
    () => Math.max(1, Math.ceil((totalItems || 0) / Math.max(1, limit))),
    [totalItems, limit],
  )

  const start = (page - 1) * limit + 1
  const end = Math.min(page * limit, totalItems)

  return (
    <div className="w-full max-w-full">
      <div className="overflow-scroll max-h-[500px] border border-line bg-white w-full max-w-full rounded-md relative custom-scrollbar">
        <TableLoadingOverlay show={showLoading} />

        <table className="min-w-full border-separate border-spacing-0">
          <thead>
            <tr className="text-left text-[0.9rem] font-semibold">
              <th
                className={clsx(
                  "border-r border-line border-b px-2 py-2.5 sticky top-0 z-10 bg-slate-100 text-center",
                )}
              >
                #
              </th>
              {columns.map((col) => (
                <th
                  key={String(col.key)}
                  className={clsx(
                    "border-r border-line border-b px-4 py-2.5 sticky top-0 z-10 bg-slate-100",
                    col.className,
                  )}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="font-medium text-center py-6 text-gray-500">
                  Không có dữ liệu
                </td>
              </tr>
            ) : (
              data.map((row, rowIndex) => (
                <tr
                  key={`row-${rowIndex}`}
                  className="border-t border-t-line hover:bg-slate-100 even:bg-slate-100 transition"
                >
                  <td
                    className={`border-line relative text-[0.9rem] tracking-tight font-medium px-2 py-2.5 border-r border-b text-center`}
                  >
                    {start + rowIndex}
                  </td>
                  {columns.map((col) => (
                    <td
                      key={String(col.key)}
                      className={clsx(
                        `border-line relative text-[0.9rem] tracking-tight font-medium px-4 py-2.5 border-r border-b`,
                        // rowIndex === data.length - 1 ? 'border-b' : 'border-b',
                        // index === columns.length - 1 ? 'border-r' : 'border-r',
                        col.className,
                      )}
                    >
                      {col.render
                        ? col.render(col?.field && (row as any)[col.field], row, rowIndex)
                        : col?.field && ((row as any)[col.field] as React.ReactNode)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="px-3 py-5 flex justify-between items-center">
        <div className="flex items-center justify-start gap-4">
          <p className="text-[0.9rem]">
            {start} - {end} trong {formatNumber(totalItems)}
          </p>
          {/* <p className='w-[2px] h-[16px] bg-gray-300'></p>
					<p className='text-sm'>
						Tổng {formatNumber(totalItems)} dòng
					</p> */}
        </div>
        <DataTablePagination pageCount={pageCount} currentPage={page} onPageChange={onPageChange} />
      </div>
    </div>
  )
}

const DataTable = memo(DataTableInner) as typeof DataTableInner
export default DataTable
