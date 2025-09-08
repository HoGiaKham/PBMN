"use client"

import React, { useEffect, useMemo, useState, useCallback } from "react"
import Link from "next/link"
import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import SearchInput from "@/components/common/form/SearchInput"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { formatDate } from "@/lib/server"
import { Clock } from "lucide-react"
import { useWorkflowBatchesQuery } from "@/hooks/queries/useWorkflowLogsQuery"
import { WorkflowBatch } from "@/features/workflow-logs/types"

export default function WorkflowBatchesPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()

  // bộ lọc & phân trang
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [businessDate, setBusinessDate] = useState<string>("")
  const [batchKey, setBatchKey] = useState<string>("")

  const { data, isLoading, refetch } = useWorkflowBatchesQuery({
    page,
    limit,
    businessDate: businessDate || undefined,
    batchKey: batchKey || undefined,
  })

  useEffect(() => {
    setHeaderSectionPage({
      title: "Workflow Batches",
      subTitle: "Các batch theo cửa sổ thời gian",
      icon: <Clock className="text-primary" />,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setHeaderSectionPage])

  const onChangePage = (newPage: number) => setPage(newPage)

  const columns: DataColumn<WorkflowBatch>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[110px] min-w-[110px] max-w-[110px] whitespace-nowrap text-center",
        render: (_: any, row) => (
          <div className="justify-center flex items-center gap-2">
            <Link
              href={`/workflow-logs/batches/${row.id}`}
              className="px-3 py-1.5 text-sm rounded border hover:bg-slate-50"
              title="Xem chi tiết workflow runs"
            >
              Xem
            </Link>
          </div>
        ),
      },
      {
        key: "batchKey",
        field: "batchKey",
        label: "Batch Key",
        className: "w-[200px] min-w-[200px] max-w-[200px] truncate font-medium",
      },
      {
        key: "businessDate",
        field: "businessDate",
        label: "Business Date (UTC)",
        className: "w-[160px] min-w-[160px] max-w-[160px] truncate",
      },
      {
        key: "windowStart",
        label: "Window Start (UTC)",
        className: "w-[220px] min-w-[220px] max-w-[220px] truncate",
        render: (_: any, row) => formatDate(row.windowStart, "HH:mm:ss dd/MM/yyyy"),
      },
      {
        key: "windowEnd",
        label: "Window End (UTC)",
        className: "w-[220px] min-w-[220px] max-w-[220px] truncate",
        render: (_: any, row) => formatDate(row.windowEnd, "HH:mm:ss dd/MM/yyyy"),
      },
      {
        key: "createdAt",
        label: "Tạo lúc",
        className: "w-[220px] min-w-[220px] max-w-[220px] truncate",
        render: (_: any, row) => formatDate(row.createdAt, "HH:mm:ss dd/MM/yyyy"),
      },
    ],
    [],
  )

  const handleSearch = useCallback(() => {
    // reset về page 1 khi tìm kiếm
    if (page !== 1) setPage(1)
    refetch()
  }, [page, refetch])

  return (
    <section>
      <div className="p-6">
        {/* Bộ lọc nhanh */}
        <div className="mb-3 flex gap-3 items-end flex-wrap">
          <div className="flex flex-col">
            <label className="text-sm mb-1">Business date (UTC)</label>
            <input
              type="date"
              value={businessDate}
              onChange={(e) => setBusinessDate(e.target.value)}
              className="border rounded px-3 py-2 w-[200px]"
            />
          </div>

          <div className="flex flex-col">
            <label className="text-sm mb-1">Batch key (yyyy-mm-dd_HH:MM)</label>
            <SearchInput
              className="w-[240px]"
              placeholder="VD: 2025-09-08_02:40"
              onChange={(val) => setBatchKey(val)}
              onSubmit={handleSearch}
              debounceDelay={300}
            />
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <label className="text-sm">Limit</label>
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value))
                if (page !== 1) setPage(1)
              }}
              className="border rounded px-2 py-2"
            >
              {[10, 20, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>

            <button onClick={handleSearch} className="px-4 py-2 rounded bg-black text-white">
              Tìm
            </button>
            <button
              onClick={() => {
                setBusinessDate("")
                setBatchKey("")
                if (page !== 1) setPage(1)
                refetch()
              }}
              className="px-4 py-2 rounded border"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Bảng dữ liệu */}
        <DataTable
          data={data?.data || []}
          columns={columns}
          loading={isLoading}
          page={data?.page ?? page}
          limit={data?.limit ?? limit}
          totalItems={data?.total ?? 0}
          onPageChange={setPage}
        />
      </div>
    </section>
  )
}
