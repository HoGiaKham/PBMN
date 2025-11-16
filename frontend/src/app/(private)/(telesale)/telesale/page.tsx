"use client"

import SearchInput from "@/components/common/form/SearchInput"
import { SearchTelesalesTaskDto, TelesalesTask } from "@/features/telesales/types"
import { useTelesalesTasksQuery } from "@/hooks/queries/useTelesalesTasksQuery"
import { useTablePagination } from "@/hooks/useTablePagination"
import { formatDate, formatNumber } from "@/lib/server"
import {
  LuPhone as Phone,
  LuRotateCcw as RotateCcw,
} from "react-icons/lu"
import React, { useCallback, useEffect, useMemo, useState } from "react"
import TableLoadingOverlay from "@/components/common/overlay/TableLoadingOverlay"
import DataTablePagination from "@/components/common/data-table/DataTablePagination"
import SelectDropdown from "@/components/common/form/dropdown/SelectDropdown"
import { BASE_LABEL_CLASS } from "@/components/common/form"
import clsx from "clsx"

export default function TelesalePage() {
  const { page, limit, setPage, setLimit } = useTablePagination(1, 20)
  const [searchText, setSearchText] = useState<string>("")
  const [filter, setFilter] = useState<SearchTelesalesTaskDto>({
    page,
    limit,
  })
  const { data, isLoading, refetch, isRefetching } = useTelesalesTasksQuery(filter)

  const handleSearch = useCallback(() => {
    setFilter((prev) => ({
      ...prev,
      phone: searchText || undefined,
      page: 1,
    }))
    setPage(1)
  }, [searchText, setPage])

  useEffect(() => {
    setFilter((prev) => ({ ...prev, page, limit }))
  }, [page, limit])

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b border-line bg-white px-4 py-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Phone className="text-primary" size={20} />
            <div>
              <h1 className="text-base font-semibold text-gray-900">Telesales</h1>
              <p className="text-[0.75rem] text-gray-500">Quản lý công việc telesales</p>
            </div>
          </div>
          <button
            onClick={() => refetch()}
            className="p-1.5 rounded-md hover:bg-gray-100 transition"
            title="Làm mới"
          >
            <RotateCcw size={16} className="text-gray-600" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="p-3 bg-slate-50">
          {/* Bộ lọc */}
          <div className="mb-3">
            <SearchInput
              className="w-[400px]"
              placeholder="Tìm kiếm theo số điện thoại..."
              onChange={(value) => setSearchText(value)}
              onSubmit={handleSearch}
              debounceDelay={300}
            />
          </div>

          {/* Table riêng cho telesales */}
          <TelesalesTaskTable
            tasks={data?.data || []}
            total={data?.total}
            limit={limit}
            page={page}
            loading={isLoading || isRefetching}
            onChangePage={setPage}
            setLimit={setLimit}
          />
        </div>
      </div>
    </div>
  )
}

interface TelesalesTaskTableProps {
  loading: boolean
  tasks: TelesalesTask[]
  total?: number
  page?: number
  limit?: number
  onChangePage: (page: number) => void
  setLimit: (limit: number) => void
}

const TelesalesTaskTable = React.memo(function TelesalesTaskTable({
  tasks,
  total = 0,
  page = 1,
  limit = 20,
  loading,
  onChangePage,
  setLimit,
}: TelesalesTaskTableProps) {
  const [showLoading, setShowLoading] = useState(false)

  useEffect(() => {
    let timeout: NodeJS.Timeout
    if (loading) setShowLoading(true)
    else timeout = setTimeout(() => setShowLoading(false), 1000)
    return () => clearTimeout(timeout)
  }, [loading])

  const pageCount = useMemo(
    () => Math.max(1, Math.ceil((total || 0) / Math.max(1, limit))),
    [total, limit],
  )

  const start = (page - 1) * limit + 1
  const end = Math.min(page * limit, total)

  return (
    <div className="w-full max-w-full relative bg-white rounded-lg border border-line">
      <TableLoadingOverlay show={showLoading} />
      <div className="overflow-auto max-h-[calc(100vh-240px)] border border-line bg-white w-full rounded-md relative custom-scrollbar">
        <table className="min-w-full border-separate border-spacing-0">
          <thead className="sticky top-0 z-10">
            <tr className="text-left text-[0.75rem] tracking-tight font-semibold bg-slate-100">
              <th className="border-r border-line border-b px-2 py-1.5 text-center min-w-[50px] max-w-[50px] w-[50px]">
                #
              </th>
              <th className="border-r border-line border-b px-2 py-1.5 min-w-[130px]">
                Số điện thoại
              </th>
              <th className="border-r border-line border-b px-2 py-1.5 min-w-[160px]">
                Tên khách hàng
              </th>
              <th className="border-r border-line border-b px-2 py-1.5 min-w-[140px]">
                Người đảm nhận
              </th>
              <th className="border-r border-line border-b px-2 py-1.5 min-w-[140px]">
                Nhân viên Ads
              </th>
              <th className="border-r border-line border-b px-2 py-1.5 min-w-[120px]">
                Trạng thái
              </th>
              <th className="border-r border-line border-b px-2 py-1.5 min-w-[80px] text-center">
                Notes
              </th>
              <th className="border-r border-line border-b px-2 py-1.5 min-w-[140px]">
                Ngày tạo
              </th>
              <th className="border-line border-b px-2 py-1.5 min-w-[140px]">
                Cập nhật lần cuối
              </th>
            </tr>
          </thead>

          <tbody>
            {tasks.length === 0 ? (
              <tr>
                <td
                  colSpan={9}
                  className="font-semibold text-center text-[0.75rem] py-6 text-slate-500"
                >
                  Không có dữ liệu
                </td>
              </tr>
            ) : (
              tasks.map((task, rowIndex) => (
                <tr
                  key={task.id}
                  className="border-t border-t-line hover:bg-blue-50/50 even:bg-slate-50/50 transition text-[0.75rem] tracking-tight font-medium cursor-pointer"
                >
                  <td className="border-line relative px-2 py-1.5 border-r border-b text-center min-w-[50px] max-w-[50px] w-[50px]">
                    {start + rowIndex}
                  </td>
                  <td className="border-line relative px-2 py-1.5 border-r border-b min-w-[130px]">
                    <div className="font-semibold text-blue-600">{task.phone}</div>
                  </td>
                  <td className="border-line relative px-2 py-1.5 border-r border-b min-w-[160px]">
                    <div className="truncate">{task.customerName || "-"}</div>
                  </td>
                  <td className="border-line relative px-2 py-1.5 border-r border-b min-w-[140px]">
                    <div className="truncate">{task.user?.fullName || task.user?.username || "-"}</div>
                  </td>
                  <td className="border-line relative px-2 py-1.5 border-r border-b min-w-[140px]">
                    <div className="truncate">{task.adsUser?.fullName || task.adsUser?.username || "-"}</div>
                  </td>
                  <td className="border-line relative px-2 py-1.5 border-r border-b min-w-[120px]">
                    {task.status ? (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[0.7rem] font-medium bg-blue-100 text-blue-700 border border-blue-200">
                        {task.status.label}
                      </span>
                    ) : (
                      <span className="text-gray-400 text-[0.7rem]">-</span>
                    )}
                  </td>
                  <td className="border-line relative px-2 py-1.5 border-r border-b min-w-[80px] text-center">
                    <div className="font-medium">{task.notes?.length || 0}</div>
                  </td>
                  <td className="border-line relative px-2 py-1.5 border-r border-b min-w-[140px]">
                    <div className="text-gray-600 text-[0.7rem]">{formatDate(task.createdAt, "HH:mm dd/MM/yyyy")}</div>
                  </td>
                  <td className="border-line relative px-2 py-1.5 border-b min-w-[140px]">
                    <div className="text-gray-600 text-[0.7rem]">{formatDate(task.updatedAt, "HH:mm dd/MM/yyyy")}</div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      
      {/* Pagination */}
      <div className="py-2 px-3 flex justify-between items-center gap-8 border-t border-line bg-white">
        <div className="min-w-max flex items-center gap-2">
          <label className={clsx(BASE_LABEL_CLASS, "!font-medium !text-[0.75rem] min-w-max")}>
            Kết quả mỗi trang:
          </label>
          <SelectDropdown<number>
            options={[10, 20, 50, 100, 200].map((v) => ({ label: v, value: v }))}
            value={limit}
            onChange={(v) => setLimit(v as number)}
            buttonClassName="!py-1 !px-2 !text-[0.75rem] min-w-[90px]"
          />
        </div>
        <div className="flex items-center gap-6">
          <p className="text-[0.75rem] font-semibold text-slate-700">
            {start} - {end} trên tổng số {formatNumber(total)}
          </p>
          <DataTablePagination
            pageCount={pageCount}
            currentPage={page}
            onPageChange={onChangePage}
          />
        </div>
      </div>
    </div>
  )
})
