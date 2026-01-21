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
  label: string | React.ReactNode
  render?: (value: any, row: T, rowIndex: number) => React.ReactNode
  className?: string
  rowClassName?: string
}

type DataTableSize = "default" | "compact"

interface DataTableProps<T> {
  data: T[] // dữ liệu 1 trang (do server trả về)
  columns: DataColumn<T>[]
  loading: boolean
  page: number // trang hiện tại (1-based)
  limit: number // limit mỗi trang
  setLimit?: (limit: number) => void
  totalItems: number // tổng bản ghi toàn bộ
  onPageChange: (page: number) => void
  size?: DataTableSize // Kích thước table: default hoặc compact
  emptyMessage?: string
  getRowClassName?: (row: T, rowIndex: number) => string
  hidePagination?: boolean // Ẩn phân trang và footer
  hideIndexColumn?: boolean // Ẩn cột thứ tự (#)
  containerClassName?: string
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
  size = "default",
  emptyMessage = "Không có dữ liệu",
  getRowClassName,
  hidePagination = false,
  hideIndexColumn = false,
  containerClassName,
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

  const isCompact = size === "compact"

  // Style classes based on size
  const headerTextClass = isCompact ? "text-[0.72rem]" : "text-[0.825rem]"
  const bodyTextClass = isCompact ? "text-[0.72rem]" : "text-[0.825rem]"
  const headerPaddingClass = isCompact ? "px-1.5 py-2" : "px-2.5 py-2"
  const bodyPaddingClass = isCompact ? "px-1.5 py-1" : "px-2.5 py-2"
  const indexWidthClass = isCompact
    ? "min-w-[45px] max-w-[45px] w-[45px]"
    : "min-w-[60px] max-w-[60px] w-[60px]"
  const footerPaddingClass = isCompact ? "py-1.5" : "py-3"
  const footerTextClass = isCompact ? "text-[0.72rem]" : "text-[0.825rem]"
  const emptyStatePaddingClass = isCompact ? "py-4" : "py-6"
  const emptyStateTextClass = isCompact ? "text-[0.72rem]" : "text-[0.825rem]"

  return (
    <div className="w-full max-w-full relative">
      <TableLoadingOverlay show={showLoading} />
      <div
        className={clsx(
          "overflow-scroll 2xl:max-h-[65vh] 3xl:max-h-[65vh] max-h-[50vh] border border-line bg-white w-full max-w-full rounded-md relative custom-scrollbar",
          containerClassName,
        )}
      >
        <table className="min-w-full border-separate border-spacing-0">
          <thead>
            <tr className={clsx("text-left", headerTextClass)}>
              {!hideIndexColumn && (
                <th
                  className={clsx(
                    "border-r border-line border-b sticky top-0 z-10 bg-slate-100 text-center",
                    headerPaddingClass,
                    indexWidthClass,
                  )}
                >
                  #
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={String(col.key)}
                  className={clsx(
                    "border-r border-line border-b sticky top-0 z-10 bg-slate-100",
                    headerPaddingClass,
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
                  colSpan={hideIndexColumn ? columns.length : columns.length + 1}
                  className={clsx(
                    "font-semibold text-center text-slate-500",
                    emptyStateTextClass,
                    emptyStatePaddingClass,
                  )}
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((row, rowIndex) => (
                <tr
                  key={`row-${rowIndex}`}
                  className={clsx(
                    "border-t border-t-line hover:bg-slate-50 even:bg-slate-100 transition font-medium",
                    bodyTextClass,
                    getRowClassName?.(row, rowIndex),
                  )}
                >
                  {!hideIndexColumn && (
                    <td
                      className={clsx(
                        "border-line relative border-r border-b text-center",
                        bodyPaddingClass,
                        indexWidthClass,
                      )}
                    >
                      {hidePagination ? rowIndex + 1 : start + rowIndex}
                    </td>
                  )}
                  {columns.map((col) => (
                    <td
                      key={String(col.key)}
                      className={clsx(
                        "border-line relative border-r border-b",
                        bodyPaddingClass,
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
      {!hidePagination && (
        <div className={clsx("flex justify-between items-center gap-10", footerPaddingClass)}>
          <div className="min-w-max flex items-center gap-3">
            <label className={clsx(BASE_LABEL_CLASS, "!font-medium min-w-max", footerTextClass)}>
              Kết quả mỗi trang:
            </label>
            <SelectDropdown<number>
              options={[10, 20, 50, 100, 200].map((v) => ({ label: v, value: v }))}
              value={limit}
              onChange={(v) => setLimit?.(v as number)}
              buttonClassName={clsx(
                isCompact
                  ? "!py-0.5 !px-1.5 min-w-[80px] text-[0.75rem]"
                  : "!py-1 !px-2 min-w-[90px]",
              )}
              position="top"
            />
          </div>
          <div className="flex items-center gap-10">
            <p className={clsx("font-semibold text-slate-700", footerTextClass)}>
              {start} - {end} trên tổng số {formatNumber(totalItems)}
            </p>
            <DataTablePagination
              pageCount={pageCount}
              currentPage={page}
              onPageChange={onPageChange}
            />
          </div>
        </div>
      )}
    </div>
  )
}

const DataTable = memo(DataTableInner) as typeof DataTableInner
export default DataTable
