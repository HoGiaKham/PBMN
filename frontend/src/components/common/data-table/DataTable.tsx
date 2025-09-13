"use client"

import TableLoadingOverlay from "@/components/common/overlay/TableLoadingOverlay"
import { formatNumber } from "@/lib/server"
import clsx from "clsx"
import React, { memo, useEffect, useMemo, useState } from "react"
import { BASE_LABEL_CLASS } from "../form"
import SelectDropdown from "../form/dropdown/SelectDropdown"
import DataTablePagination from "./DataTablePagination"

export type DataColumn<T> = {
  key: string
  field?: keyof T
  label: string
  render?: (value: any, row: T, rowIndex: number) => React.ReactNode
  className?: string
  rowClassName?: string
}

interface DataTableProps<T> {
  data: T[] // dữ liệu 1 trang (do server trả về)
  columns: DataColumn<T>[]
  loading: boolean
  page: number // trang hiện tại (1-based)
  limit: number // limit mỗi trang
  setLimit?: (limit: number) => void
  totalItems: number // tổng bản ghi toàn bộ
  onPageChange: (page: number) => void
}

function DataTableInner<T>({
  data,
  columns,
  loading,
  page,
  limit = 20,
  setLimit,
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
    <div className="w-full max-w-full relative">
      <TableLoadingOverlay show={showLoading} />
      <div className="overflow-scroll 2xl:max-h-[65vh] 3xl:max-h-[65vh] max-h-[50vh] border border-line bg-white w-full max-w-full rounded-md relative custom-scrollbar">
        <table className="min-w-full border-separate border-spacing-0">
          <thead>
            <tr className="text-left text-[0.825rem] tracking-tight font-semibold">
              <th
                className={clsx(
                  "border-r border-line border-b px-2.5 py-2 sticky top-0 z-10 bg-slate-100 text-center min-w-[60px] max-w-[60px] w-[60px]",
                )}
              >
                #
              </th>
              {columns.map((col) => (
                <th
                  key={String(col.key)}
                  className={clsx(
                    "border-r border-line border-b px-2.5 py-2 sticky top-0 z-10 bg-slate-100",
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
                <td
                  colSpan={columns.length + 1}
                  className="font-semibold text-center text-sm py-6 text-slate-500"
                >
                  Không có dữ liệu
                </td>
              </tr>
            ) : (
              data.map((row, rowIndex) => (
                <tr
                  key={`row-${rowIndex}`}
                  className="border-t border-t-line hover:bg-slate-50 even:bg-slate-100 transition text-[0.825rem] tracking-tight font-medium"
                >
                  <td
                    className={`border-line relative px-2.5 py-2 border-r border-b text-center min-w-[60px] max-w-[60px] w-[60px]`}
                  >
                    {start + rowIndex}
                  </td>
                  {columns.map((col) => (
                    <td
                      key={String(col.key)}
                      className={clsx(
                        `border-line relative px-2.5 py-2 border-r border-b`,
                        col.className,
                        col.rowClassName,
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
      <div className="py-3 flex justify-between items-center gap-10">
        <div className="min-w-max flex items-center gap-3">
          <label className={clsx(BASE_LABEL_CLASS, "!font-medium min-w-max")}>
            Kết quả mỗi trang:
          </label>
          <SelectDropdown<number>
            options={[10, 20, 50, 100, 200].map((v) => ({ label: v, value: v }))}
            value={limit}
            onChange={(v) => setLimit?.(v as number)}
            buttonClassName="!py-1 !px-2 min-w-[90px]"
          />
        </div>
        <div className="flex items-center gap-10">
          <p className="text-[0.85rem] font-semibold text-slate-700">
            {start} - {end} trên tổng số {formatNumber(totalItems)}
          </p>
          <DataTablePagination
            pageCount={pageCount}
            currentPage={page}
            onPageChange={onPageChange}
          />
        </div>
      </div>
    </div>
  )
}

const DataTable = memo(DataTableInner) as typeof DataTableInner
export default DataTable
