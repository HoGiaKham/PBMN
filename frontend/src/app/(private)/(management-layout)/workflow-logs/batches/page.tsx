"use client"

import LinkButton from "@/components/common/button/LinkButton"
import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import { BaseTextInput } from "@/components/common/form"
import SearchInput from "@/components/common/form/SearchInput"
import { WorkflowBatch } from "@/features/workflow-logs/types"
import { useWorkflowBatchesQuery } from "@/hooks/queries/useWorkflowLogsQuery"
import { formatDate } from "@/lib/server"
import Link from "next/link"
import { useMemo, useState } from "react"

export default function WorkflowBatchesPage() {
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [batchKey, setBatchKey] = useState<string>("")
  const [businessDate, setBusinessDate] = useState<string>("")

  const { data, isLoading, refetch } = useWorkflowBatchesQuery({
    page,
    limit,
    batchKey: batchKey || undefined,
    businessDate: businessDate || undefined,
  })

  const columns: DataColumn<WorkflowBatch>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[70px] text-center",
        render: (_: any, row) => (
          <div className="flex items-center justify-center">
            <LinkButton
              size="sm"
              variant="outline"
              href={`/workflow-logs/runs?batchId=${row.id}`}
              className="min-w-max"
            >
              Xem lịch sử chạy
            </LinkButton>
          </div>
        ),
      },
      { key: "id", field: "id", label: "Batch ID", className: "w-[110px] text-right" },
      { key: "batchKey", field: "batchKey", label: "Batch Key", className: "w-[220px] truncate" },
      {
        key: "businessDate",
        field: "businessDate",
        label: "Business date",
        className: "w-[160px]",
      },
      {
        key: "windowStart",
        label: "Window Start",
        className: "w-[200px]",
        render: (_: any, row) => formatDate(row.windowStart, "HH:mm:ss dd/MM/yyyy"),
      },
      {
        key: "windowEnd",
        label: "Window End",
        className: "w-[200px]",
        render: (_: any, row) =>
          row.windowEnd ? formatDate(row.windowEnd, "HH:mm:ss dd/MM/yyyy") : "-",
      },
    ],
    [],
  )

  return (
    <section>
      <div className="p-content">
        <div className="mb-3 flex gap-3 items-end flex-wrap">
          <div className="w-[350px]">
            <SearchInput
              placeholder="Tìm theo Batch Key…"
              onChange={(v) => setBatchKey(v)}
              onSubmit={() => {
                setPage(1)
                refetch()
              }}
              debounceDelay={300}
            />
          </div>
          <div className="w-[300px]">
            <BaseTextInput
              value={businessDate}
              placeholder="Business date (YYYY-MM-DD)"
              onChange={(v) => setBusinessDate(v)}
              onSubmit={() => {
                setPage(1)
                refetch()
              }}
            />
          </div>
        </div>

        <DataTable
          data={data?.data || []}
          columns={columns}
          loading={isLoading}
          page={data?.page ?? page}
          limit={data?.limit ?? limit}
          totalItems={data?.total ?? 0}
          onPageChange={setPage}
          setLimit={setLimit}
        />
      </div>
    </section>
  )
}
